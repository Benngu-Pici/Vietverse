// Browser regression check for the production preview, using a dedicated Chrome CDP session.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {PerspectiveCamera,Vector3} from '../frontend/node_modules/three/build/three.module.js';
import {SPAWN,CAMERA_ANGLE,surface,SKIFF_START} from '../frontend/src/game/world/ground.js';
const base=process.argv[2] || 'http://127.0.0.1:5195';
const cdp='http://127.0.0.1:'+(process.argv[3] || 9338);
const tab=await (await fetch(cdp+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);
await new Promise(resolve=>ws.onopen=resolve);
const pending=new Map(),errors=[];let seq=0;
ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  if(m.method==='Runtime.consoleAPICalled' && m.params.type==='error' && m.params.args.some(a=>/Shader Error|VALIDATE_STATUS/.test(a.value))) errors.push('Water shader failed to compile');
  if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
async function send(method,params={}){const msg=await new Promise(r=>{pending.set(++seq,r);ws.send(JSON.stringify({id:seq,method,params}));});if(msg.error)throw Error(msg.error.message);return msg.result;}
async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(expr){for(let i=0;i<100;i++){if(await ev('Boolean('+expr+')'))return;await pause(150);}throw Error('Timed out: '+expr+' '+await ev('document.body.innerText.slice(0,400)'));}
async function start(){await send('Page.navigate',{url:base+'/game3d'});await until("document.querySelector('.harbor-heading span') && window.liveGL?.()===1");await pause(800);}
const region="document.querySelector('.harbor-heading span')?.textContent";
async function key(type,code){await send('Input.dispatchKeyEvent',{type,code,key:code.slice(-1).toLowerCase()});}
async function clickAt(x,y){
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x,y});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',x,y});
}
async function clickGround(from,x,z,height=surface(x,z)){
  const at=new Vector3(from.x,(from.height ?? surface(from.x,from.z))+.78,from.z);
  const cam=new PerspectiveCamera(32,960/650,.15,120),pitch=49*Math.PI/180;
  cam.position.copy(at).add(new Vector3(Math.sin(CAMERA_ANGLE)*Math.cos(pitch),Math.sin(pitch),Math.cos(CAMERA_ANGLE)*Math.cos(pitch)).multiplyScalar(20.5));
  cam.lookAt(at);cam.updateMatrixWorld();
  const point=new Vector3(x,height,z).project(cam);
  assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1,'destination on screen');
  await clickAt((point.x+1)*480,(1-point.y)*325);
}
async function clickControl(selector){
  const [x,y]=await ev(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
  await clickAt(x,y);
}
try{
  await send('Page.enable');await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`const contexts=new Set(),original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...a){const gl=original.apply(this,a);if(gl && a[0]==='webgl2')contexts.add(gl);return gl;};
    window.liveGL=()=>Array.from(contexts).filter(gl=>!gl.isContextLost()).length;
    const sessions=[];window.AudioContext=class extends AudioContext {constructor(...a){super(...a);sessions.push(this);}};
    window.activeAudio=()=>sessions.filter(c=>c.state!=='closed').length;
    window.runningAudio=()=>sessions.some(c=>c.state==='running');
  `});
  await send('Emulation.setDeviceMetricsOverride',{width:960,height:650,deviceScaleFactor:1,mobile:false});
  await start();
  for(const name of ['traveler','vietverse']){
    await until("performance.getEntriesByType('resource').some(e=>e.name.endsWith('/game/models/"+name+".glb') && e.decodedBodySize>0)");
  }
  await ev("document.querySelector('.harbor-emotes button').click()");
  await until("document.querySelectorAll('.harbor-bubble').length===2");
  for(let i=0;i<2;i++){await ev("document.querySelector('.harbor-mood-btn').click()");await pause(300);}
  await until("document.querySelector('.harbor-mood-btn').innerText.includes('Đêm đèn lồng')");
  await pause(900);
  await ev("document.querySelector('.harbor-mood-btn').click()");
  await pause(2300);
  console.log('GLB resources, companion reaction and three lighting states loaded');
  if(process.argv[4])await writeFile(process.argv[4],Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  await clickGround(SPAWN,.02,6.3);
  await until(region+"==='Bãi cát'");console.log('Mouse reached near bank');
  // Walk back along the bridge (camera-relative forward and right).
  await key('keyDown','KeyW');await key('keyDown','KeyD');
  await until(region+"==='Bờ xưởng in'");await key('keyUp','KeyW');await key('keyUp','KeyD');console.log('WASD crossed bridge');
  for(let i=0;i<4;i++){
    await ev("document.querySelector('.harbor-home[href=\"/\"]').click()");await until("!document.querySelector('.harbor-game') && liveGL()===0 && activeAudio()===0");
    await ev("history.back()");await until("document.querySelector('.harbor-game canvas') && liveGL()===1");
    await until(region+"==='Cầu tre'");
  }
  console.log('Four SPA exit/re-entry cycles: 0 active WebGL contexts on exit, 1 on entry');
  await pause(750);
  if(await ev("document.querySelector('.harbor-sound').getAttribute('aria-pressed')==='true'")) await clickControl('.harbor-sound');
  await clickControl('.harbor-sound');await until("runningAudio()");
  await clickGround(SPAWN,5.1,-2.59);
  await until(region+"==='Bãi lội'");await until("document.querySelector('.harbor-skiff button')?.textContent.includes('Lên thuyền')");
  await key('keyDown','KeyE');await key('keyUp','KeyE');
  await until(region+"==='Trên thuyền'");await pause(900);
  await clickGround({...SKIFF_START,height:.35},7.2,0,0);
  await until("document.querySelector('.harbor-skiff span')");
  await pause(1600);
  await clickGround({x:7.2,z:0,height:.35},8.5,-1.75,0);
  await until("document.querySelector('.harbor-skiff button')?.textContent.includes('Lên bờ')");
  await clickControl('.harbor-skiff button');await until(region+"==='Bờ xưởng in'");
  console.log('Shallows, boarding with E, mouse rowing and docking verified');
  await ev("document.querySelector('.harbor-home[href=\"/\"]').click()");await until("liveGL()===0 && activeAudio()===0");
  await ev("history.back()");await until("document.querySelector('.harbor-sound')?.getAttribute('aria-pressed')==='true' && liveGL()===1");
  await clickControl('.harbor-mood-btn');await clickControl('.harbor-mood-btn');await until("runningAudio()");
  assert.equal(await ev("document.querySelector('.harbor-ink strong').innerText"),'Đèn Lồng Ký Ức');
  await clickGround(SPAWN,-4.0,-4.65);
  await until("document.querySelector('.harbor-ink')?.textContent.includes('An Nhiên')");
  if(process.argv[5]){
    await pause(1200);
    await writeFile(process.argv[5],Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  }
  await clickControl('.harbor-mood-btn');await until("!document.querySelector('.harbor-ink')");
  await start();await pause(900);
  await clickGround(SPAWN,0.02,6.3);await until(region+"==='Bãi cát'");await pause(1200);
  await clickGround({x:0.02,z:6.3},5.0,6.55);await until(region+".includes('Hải An')");await pause(1700);
  await clickControl('.harbor-mood-btn');await clickControl('.harbor-mood-btn');
  await until("document.querySelector('.harbor-ink')?.textContent.includes('Hải An')");
  await clickGround({x:5.0,z:6.55},8.4,8.05);
  await until("document.querySelector('.harbor-ink')?.textContent.includes('Minh Khang')");
  await clickControl('.harbor-sound');await until("activeAudio()===0");
  console.log('All three lamp rubbings, daylight hide, sound preference and audio cleanup verified');
  await start();
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});await pause(450);
  const stick=await ev("(()=>{const r=document.querySelector('.harbor-stick').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};})()");
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[stick]});
  await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:stick.x+17,y:stick.y+24}]});
  await until(region+"==='Bãi cát'");await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.equal(await ev("document.querySelector('.harbor-stick span').style.transform"),'none');
  console.log('Touch joystick reached sand and reset after release');
  const gpu=await ev("(()=>{const gl=document.querySelector('canvas').getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);})()");
  await key('keyDown','KeyS');
  const stats=await ev(`new Promise(resolve=>{let prev=performance.now(),ms=[];function frame(t){if(t>prev)ms.push(t-prev);prev=t;if(ms.length<120)requestAnimationFrame(frame);else{ms.sort((a,b)=>a-b);resolve({median:ms[60],p95:ms[114],over33:ms.filter(v=>v>33).length});}}requestAnimationFrame(frame)})`);
  await key('keyUp','KeyS');
  const buffer=await ev("(()=>{const c=document.querySelector('canvas');return [c.width,c.height]})()");
  console.log('390×844 headless movement baseline (ms)',gpu,stats,'3D buffer',buffer);
  await send('Page.navigate',{url:base+'/minigame'});await until("document.querySelector('.exp-action') && liveGL()===1");console.log('Legacy Three.js adventure rendered');
  assert.deepEqual(errors,[]);
}finally{ws.close();await fetch(cdp+'/json/close/'+tab.id);}
