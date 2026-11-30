// Browser regression check for the production preview, using a dedicated Chrome CDP session.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {PerspectiveCamera,Vector3} from '../frontend/node_modules/three/build/three.module.js';
import {SPAWN,CAMERA_ANGLE,surface} from '../frontend/src/game/world/ground.js';
const base=process.argv[2] || 'http://127.0.0.1:5195';
const cdp='http://127.0.0.1:'+(process.argv[3] || 9338);
const tab=await (await fetch(cdp+'/json/new?about:blank',{method:'PUT'})).json();
const ws=new WebSocket(tab.webSocketDebuggerUrl);
await new Promise(resolve=>ws.onopen=resolve);
const pending=new Map(),errors=[];let seq=0;
ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);
  if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
async function send(method,params={}){const msg=await new Promise(r=>{pending.set(++seq,r);ws.send(JSON.stringify({id:seq,method,params}));});if(msg.error)throw Error(msg.error.message);return msg.result;}
async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(expr){for(let i=0;i<100;i++){if(await ev(expr))return;await pause(150);}throw Error('Timed out: '+expr+' '+await ev('document.body.innerText.slice(0,250)'));}
async function start(){await send('Page.navigate',{url:base+'/game3d'});await until("document.querySelector('.harbor-heading span') && window.liveGL?.()===1");await pause(800);}
const region="document.querySelector('.harbor-heading span')?.textContent";
async function key(type,code){await send('Input.dispatchKeyEvent',{type,code,key:code.slice(-1).toLowerCase()});}
try{
  await send('Page.enable');await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`const contexts=new Set(),original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(...a){const gl=original.apply(this,a);if(gl && a[0]==='webgl2')contexts.add(gl);return gl;};
    window.liveGL=()=>Array.from(contexts).filter(gl=>!gl.isContextLost()).length;
  `});
  await send('Emulation.setDeviceMetricsOverride',{width:960,height:650,deviceScaleFactor:1,mobile:false});
  await start();
  if(process.argv[4])await writeFile(process.argv[4],Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
  // Mouse target on the near sand, projected from the known spawn camera.
  const aim=new Vector3(SPAWN.x,surface(SPAWN.x,SPAWN.z)+.67,SPAWN.z);
  const cam=new PerspectiveCamera(32,960/650,.15,110),pitch=51*Math.PI/180;
  cam.position.copy(aim).add(new Vector3(Math.sin(CAMERA_ANGLE)*Math.cos(pitch),Math.sin(pitch),Math.cos(CAMERA_ANGLE)*Math.cos(pitch)).multiplyScalar(22));
  cam.lookAt(aim);cam.updateMatrixWorld();
  const p=new Vector3(.02,surface(.02,6.3),6.3).project(cam);
  const x=(p.x+1)*480,y=(1-p.y)*325;
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x,y});await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',x,y});
  await until(region+"==='Bãi cát'");console.log('Mouse reached near bank');
  // Walk back along the bridge (camera-relative forward and right).
  await key('keyDown','KeyW');await key('keyDown','KeyD');
  await until(region+"==='Bờ xưởng in'");await key('keyUp','KeyW');await key('keyUp','KeyD');console.log('WASD crossed bridge');
  for(let i=0;i<4;i++){
    await ev("document.querySelector('.harbor-home').click()");await until("!document.querySelector('.harbor-game') && liveGL()===0");
    await ev("history.back()");await until("document.querySelector('.harbor-game canvas') && liveGL()===1");
    await until(region+"==='Cầu tre'");
  }
  console.log('Four SPA exit/re-entry cycles: 0 active WebGL contexts on exit, 1 on entry');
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
  console.log('390×844 headless movement baseline (ms)',gpu,stats);
  await send('Page.navigate',{url:base+'/minigame'});await until("document.querySelector('.exp-action') && liveGL()===1");console.log('Legacy Three.js adventure rendered');
  assert.deepEqual(errors,[]);
}finally{ws.close();await fetch(cdp+'/json/close/'+tab.id);}
