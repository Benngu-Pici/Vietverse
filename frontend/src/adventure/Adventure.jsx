import React,{useEffect,useRef,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {onAuthStateChanged} from 'firebase/auth';
import {onValue,ref} from 'firebase/database';
import {auth,rtdb,AI_CHAT_ENDPOINT} from '../config/firebase';
import {stops} from './content';
import {createWorld} from './world';
import {defaultLook,readGuestLook} from '../game/actors/appearance';
import {commit,keyFor,loadSave} from './save';
import './adventure.css';

const actions={npc:'Trò chuyện',chest:'Mở rương',item:'Nhặt ngọc'};
const numeral=n=>String(n).padStart(2,'0');
export default function Adventure(){
  const [user,setUser]=useState(undefined),[look,setLook]=useState(defaultLook);
  useEffect(()=>{let off;const unsub=onAuthStateChanged(auth,u=>{
    off?.();setLook(u ? defaultLook : readGuestLook());setUser(u);
    if(u)off=onValue(ref(rtdb,'players/'+u.uid+'/adventureLook'),s=>setLook(s.val()||defaultLook));
  });return ()=>{off?.();unsub();};},[]);
  return user===undefined?<p>Đang mở sổ hành trình…</p>:<Journey key={user?.uid||'guest'} saveKey={keyFor(user?.uid)} look={look}/>;
}

function Journey({saveKey,look}){
  const search=useLocation().search;
  const first=stops.find(s=>[s.name,s.id].includes(new URLSearchParams(search).get('province')))||stops[0];
  const [stop,setStop]=useState(first),[near,setNear]=useState(null),[panel,setPanel]=useState('');
  const [save,setSave]=useState(()=>loadSave(saveKey)),[feedback,setFeedback]=useState(''),[review,setReview]=useState(0);
  const [query,setQuery]=useState(''),[letter,setLetter]=useState(''),[sending,setSending]=useState(false),[error,setError]=useState(false);
  const host=useRef(),world=useRef(),api=useRef({}),dialog=useRef(),busy=useRef(false),active=useRef(stop),lastTrigger=useRef();
  const count=save.trials[stop.id]||0, goal=Math.min(3,stop.quiz.length),passed=count>=goal,got=save.pieces.includes(stop.id);
  const [talkId,setTalkId]=useState(''),[readReturn,setReadReturn]=useState('');
  const talk=stop.talk?.nodes.find(n=>n.id===talkId);
  function story(next){if(next==='quiz')open('quiz');else if(next==='end')close();else setTalkId(next);}
  const q=stop.quiz[(passed?review:count)%stop.quiz.length];
  const act=async fn=>{const next=await commit(saveKey,fn);setSave(next);return next;};
  function open(name){if(name==='read')setReadReturn(panel);lastTrigger.current=document.activeElement;setFeedback('');setPanel(name);}
  function close(){setPanel('');setFeedback('');}
  function travel(s){world.current?.travel(s);setStop(s);active.current=s;setNear(null);setReview(0);setLetter('');close();}
  async function interact(kind){
    if(kind==='npc'){setTalkId(stop.talk?.start);if(!passed)setReview(count);open('npc');return;}
    if(kind==='item'){
      await act(s=>s.items.includes(stop.id)?s:{...s,items:[...s.items,stop.id],coins:s.coins+2,hints:s.hints+((s.items.length+1)%3===0?3:0)});
      setFeedback('Đã nhặt ngọc gió · +2 xu. Mỗi bộ ba viên tặng 3 lượt hỏi rồng.');return;
    }
    if(kind==='chest'){
      if(!passed){setFeedback('Rương còn khóa. Hãy gặp '+stop.npc+' ở sân đình.');return;}
      await act(s=>s.pieces.includes(stop.id)?s:{...s,pieces:[...s.pieces,stop.id],coins:s.coins+10});
      open('treasure');
    }
  }
  async function answer(i){
    if(q.correct!==i){setFeedback('Chưa khớp với ghi chép. Hãy mở trang đọc và thử lại.');return;}
    if(!passed){await act(s=>{
      if((s.trials[stop.id]||0)!==count)return s;
      return {...s,trials:{...s.trials,[stop.id]:count+1},hints:s.hints+(count+1===goal?1:0)};
    });}
    setReview((passed?review+1:count+1)%stop.quiz.length);setFeedback(q.explain);setPanel('result');
  }
  async function ask(e){
    e.preventDefault();if(busy.current||!query.trim())return;busy.current=true;setSending(true);
    let reserved=false;
    try{
      await act(s=>{if(s.hints<1)throw Error('Bạn cần hoàn thành một thử thách để nhận lượt.');reserved=true;return {...s,hints:s.hints-1};});
      const r=await fetch(AI_CHAT_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(65000),body:JSON.stringify({messages:[{role:'user',content:'Bạn là rồng nhỏ Vietverse. Gợi ý ngắn bằng tiếng Việt, đừng chọn đáp án hộ. Tư liệu '+stop.name+': '+stop.culture.text.slice(0,1600)+' '+stop.history.text.slice(0,1600)+'\nThử thách: '+q.q+'\nNgười chơi hỏi: '+query.trim()}]})});
      const data=await r.json();if(!r.ok||!data.reply)throw Error('Rồng chưa kết nối được. Lượt hỏi đã được hoàn lại.');
      setLetter(data.reply);setQuery('');
    }catch(err){if(reserved)await act(s=>({...s,hints:s.hints+1}));setLetter(reserved?'Rồng chưa kết nối được. Lượt hỏi đã được hoàn lại.':err.message);}
    finally{busy.current=false;setSending(false);}
  }
  api.current={paused:!!panel,items:save.items,onStop:s=>{active.current=s;setStop(s);setFeedback('');setLetter('');setReview(0);},onNear:setNear,interact};
  useEffect(()=>{document.title='Ấn ký Lạc Hồng · Vietverse';try{world.current=createWorld(host.current,api,active.current,look);}catch(e){console.error(e);setError(true);}return ()=>world.current?.dispose();},[look]);
  useEffect(()=>{function sync(e){if(e.key===saveKey)setSave(loadSave(saveKey));}window.addEventListener('storage',sync);return ()=>window.removeEventListener('storage',sync);},[saveKey]);
  useEffect(()=>{if(panel&&!dialog.current.open)dialog.current.showModal();if(!panel&&dialog.current.open){dialog.current.close();lastTrigger.current?.focus?.();}},[panel]);
  const readLink='/explore?province='+encodeURIComponent(stop.id);
  return <main className="vv-exp">
    <header className="exp-head"><Link to="/" className="exp-brand"><img src="/assets/images/rong-lac-hong.jpg" alt=""/>Vietverse</Link><nav><Link to="/explore">Khám phá</Link><Link to="/minigame/community">Map cộng đồng</Link><Link to="/profile">Hồ sơ</Link></nav></header>
    <div className="exp-intro"><div><small>VIETVERSE ADVENTURES</small><h1>Ấn ký Lạc Hồng</h1><p>Gió cuốn mất 36 mảnh hoa văn trên mặt trống. Cùng rồng nhỏ Vietverse đi tìm từng mảnh qua lời kể của người giữ chuyện.</p></div><button onClick={()=>open('bag')}>Túi hành trang <b>{save.coins} xu</b></button></div>
    <div className="exp-layout"><section className="exp-stage" aria-label="Thế giới 3D"><div ref={host} className="exp-canvas"/>
      <div className="exp-location"><small>TRẠM {numeral(stop.index+1)} / 36</small><strong>{stop.name}</strong></div>
      <button className="exp-atlas" onClick={()=>open('map')}>Địa đồ ↗</button>
      {error&&<div className="exp-error">Trình duyệt chưa mở được WebGL 2. Bạn vẫn có thể đọc và làm thử thách.<button onClick={()=>interact('npc')}>Gặp người giữ chuyện</button>{passed&&<button onClick={()=>interact('chest')}>Nhận mảnh ghép</button>}</div>}
      {near&&<button className="exp-action" onClick={()=>interact(near)}>{actions[near]} {near==='npc'?'· '+stop.npc:''} <kbd>E</kbd></button>}
    </section><aside className="exp-journal"><small>SỔ HÀNH TRÌNH</small><h2>{got?'Dấu ấn đã khắc':passed?'Theo dấu kho báu':'Người giữ chuyện'}</h2>
      <p>{got?'Một nét hoa văn đã trở về mặt trống. Mở địa đồ để chọn trạm tiếp theo.':passed?'Từ sân đình, đi sang phải rồi tiến về phía trước màn hình. Rương viền vàng nằm bên mép sân.':'Đến sân đình gặp '+stop.npc+'. Đọc ghi chép của vùng đất này để giải thử thách.'}</p>
      <ol><li><button onClick={()=>open('read')}>Đọc ghi chép Explore ↗</button></li><li>Giải thử thách <b>{Math.min(count,goal)}/{goal}</b></li><li>{got?'Đã tìm thấy mảnh hoa văn':'Tìm rương di sản'}</li></ol>
      <button className="exp-guide" onClick={()=>open('dragon')}>Hỏi rồng Vietverse <b>{save.hints} lượt</b></button>
      <div className="exp-progress"><span>Mặt trống Lạc Hồng <b>{save.pieces.length}/36</b></span><progress value={save.pieces.length} max="36"/></div>
    </aside></div>
    <footer>Chạm mặt đất để đi · WASD hoặc phím mũi tên để di chuyển · E để tương tác.</footer>
    {!panel&&feedback&&<p role="status" className="exp-note">{feedback}</p>}
    <dialog ref={dialog} onCancel={close} aria-labelledby="exp-title"><button className="exp-close" aria-label="Đóng" onClick={close}>×</button><small>{stop.name.toLocaleUpperCase('vi')}</small>
    <h2 id="exp-title">{{map:'Địa đồ hành trình',bag:'Túi hành trang',read:'Ghi chép Explore',npc:stop.npc,quiz:'Thử thách của người giữ chuyện',result:'Lời giải',dragon:'Rồng nhỏ Vietverse',treasure:save.pieces.length===36?'Mặt trống đã liền hoa văn':'Mảnh hoa văn đã trở về'}[panel]}</h2>
    {panel==='map'&&<div className="exp-stops">{stops.map(s=><button key={s.id} onClick={()=>travel(s)}><small>{numeral(s.index+1)} {save.pieces.includes(s.id)?'✓':''}</small>{s.name}</button>)}</div>}
    {panel==='bag'&&<><p>{save.coins} xu đồng · {save.items.length} ngọc gió · {save.hints} lượt hỏi rồng</p><h3>Mảnh hoa văn ({save.pieces.length}/36)</h3><p>{save.pieces.map(id=>stops.find(s=>s.id===id)?.name).join(' · ')||'Hãy mở chiếc rương đầu tiên ở sân đình.'}</p><Link to="/profile">Tùy chỉnh nhân vật 3D ↗</Link></>}
    {panel==='read'&&<>{[stop.culture,stop.history].map(a=><article key={a.title}><h3>{a.title}</h3><p>{a.text}</p></article>)}{readReturn&&<button onClick={()=>open(readReturn)}>Quay lại thử thách</button>} <Link to={readLink}>Mở địa phương trong Explore ↗</Link></>}
    {panel==='npc'&&<><p>{talk?.text || stop.intro}</p>{talk&&<div className="exp-options">{(talk.choices || [{label:'Nghe tiếp',next:talk.next || 'end'}]).map(c=><button key={c.label} onClick={()=>story(c.next)}>{c.label}</button>)}</div>}<button onClick={()=>open('read')}>Xem trang đọc</button> <button onClick={()=>open('quiz')}>{passed?'Ôn thêm câu hỏi':'Nhận thử thách'}</button></>}
    {panel==='quiz'&&<><p>{q.q}</p><div className="exp-options">{q.options.map((o,i)=><button key={i} onClick={()=>answer(i)}>{o}</button>)}</div><p role="status">{feedback}</p><button onClick={()=>open('read')}>Tra ghi chép</button></>}
    {panel==='result'&&<><p>{feedback}</p>{passed&&<p>Đã mở khóa rương ở phía đông nam sân đình. Lần đầu vượt trạm nhận 1 lượt hỏi rồng.</p>}{passed&&<button onClick={()=>open('quiz')}>Ôn câu kế tiếp</button>} <button onClick={()=>passed?close():open('quiz')}>{passed?'Đi tìm rương':'Câu tiếp theo'}</button></>}
    {panel==='treasure'&&<><p>{save.pieces.length===36?'Tiếng trống lại vang lên. Những câu chuyện bạn mang về đã đánh thức đủ 36 đường hoa văn.':'Dấu ấn '+stop.name+' đã được khắc lên mặt trống. Phần thưởng lần đầu mở rương là 10 xu đồng.'}</p><button onClick={()=>open('map')}>Chọn chặng tiếp theo</button></>}
    {panel==='dragon'&&<form onSubmit={ask}><p>Hỏi mình về {stop.name} nhé! Mỗi câu hỏi dùng 1 lượt. Vượt trạm được 1 lượt, tìm đủ mỗi 3 viên ngọc gió được 3 lượt.</p><label>Câu hỏi của bạn<textarea value={query} maxLength={500} onChange={e=>setQuery(e.target.value)} placeholder="Chi tiết nào trong bài giúp mình giải câu đố?"/></label><button disabled={sending||!save.hints||!query.trim()}>{sending?'Rồng đang đọc…':'Hỏi Vietverse · '+save.hints+' lượt còn lại'}</button>{letter&&<p role="status">{letter}</p>}</form>}
    </dialog>
  </main>;
}

