import {readFile,writeFile} from 'node:fs/promises';
// Run against a dedicated Chrome test profile and the Vite development server.
const port=process.argv[2] || '9338';
const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
const tab=tabs.find(t=>t.url.includes('/minigame'));
if(!tab)throw Error('Open /minigame in the test profile first.');
const socket=new WebSocket(tab.webSocketDebuggerUrl);
await new Promise(resolve=>socket.onopen=resolve);
let sequence=0;
const replies=new Map();
socket.onmessage=event=>{const msg=JSON.parse(event.data);if(replies.has(msg.id)){replies.get(msg.id)(msg.result);replies.delete(msg.id);}};
function send(method,params={}){return new Promise(resolve=>{replies.set(++sequence,resolve);socket.send(JSON.stringify({id:sequence,method,params}));});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception.description);return r.result.value;}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function click(selector){await evaluate('document.querySelector('+JSON.stringify(selector)+').click()');await wait(350);}
async function choose(label){await evaluate('Array.from(document.querySelectorAll("dialog button")).find(b=>b.textContent.includes('+JSON.stringify(label)+')).click()');await wait(350);}
try{
  await send('Page.navigate',{url:process.argv[3] || 'http://127.0.0.1:5194/minigame'});
  for(let i=0;i<70;i++){await wait(300);if(await evaluate('!!document.querySelector(".exp-action")'))break;}
  // This script is only for a dedicated guest test profile.
  if(await evaluate('localStorage.getItem("vietverse.expedition.1.guest")')){
    await evaluate('localStorage.removeItem("vietverse.expedition.1.guest")');
    await send('Page.reload');await wait(2200);
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
  await wait(700);
  console.log(await evaluate('document.body.innerText.slice(0,1100)'));
  if(process.argv[4])await writeFile(process.argv[4],Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  await click('.exp-action');await choose('Nhận thử thách');
  const maps=JSON.parse(await readFile(new URL('../exports/maps-npcs.json',import.meta.url),'utf8'));
  const answers=Object.values(maps).find(m=>m.npcs[0]?.name==='An Nhiên').npcs[0].quiz.slice(0,3).map(q=>q.correct);
  for(let i=0;i<3;i++){await click('.exp-options button:nth-child('+(answers[i]+1)+')');await choose(i===2?'Đi tìm rương':'Câu tiếp theo');}
  const saved=JSON.parse(await evaluate('localStorage.getItem("vietverse.expedition.1.guest")'));
  if(saved.hints!==1||saved.trials.VNHN!==3)throw Error('Trial reward mismatch');
  // Project the chest's world position onto the ground using the spawn camera.
  await evaluate(`(async()=>{
    const three=await import('/node_modules/three/build/three.module.js');
    const canvas=document.querySelector('.exp-canvas canvas'),r=canvas.getBoundingClientRect();
    const c=new three.PerspectiveCamera(39,r.width/r.height,.1,160);
    c.position.set(0,15.5,21);c.lookAt(0,1.25,1);c.updateMatrixWorld();
    const pt=new three.Vector3(6,.32,4).project(c);
    canvas.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+(pt.x+1)*r.width/2,clientY:r.top+(1-pt.y)*r.height/2}));
  })()`);
  for(let i=0;i<80;i++){await wait(200);if(await evaluate("document.querySelector('.exp-action')?.textContent.includes('Mở rương')"))break;}
  await click('.exp-action');await wait(350);
  const chest=JSON.parse(await evaluate('localStorage.getItem("vietverse.expedition.1.guest")'));
  if(chest.coins!==10||chest.pieces.length!==1)throw Error('Chest reward mismatch');
  await choose('Chọn chặng tiếp theo');await choose('Quần đảo Hoàng Sa');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await wait(500);
  console.log('Mobile and destination',await evaluate('[innerWidth,document.documentElement.scrollWidth,document.querySelector(".exp-location").textContent]'));
  await click('.exp-atlas');console.log('Atlas stops',await evaluate('document.querySelectorAll(".exp-stops button").length'));
}finally{socket.close();}



