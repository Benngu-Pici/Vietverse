import * as T from 'three';
import { dressTrail } from './scenery';
import { workshop } from './models';
import { stops } from './content';

export function createWorld(host,api,initial,avatar) {
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
  const scene=new T.Scene(), sky='#ccece4';
  scene.background=new T.Color(sky); scene.fog=new T.Fog(sky,46,105);
  const camera=new T.PerspectiveCamera(39,1,.1,160);
  scene.add(new T.HemisphereLight('#fff4d8','#d0ac9c',2.15));
  const sun=new T.DirectionalLight('#fff3cd',2.35);sun.position.set(-12,22,9);scene.add(sun);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:.5,far:95});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.06;scene.add(sun.target);
  const kit=workshop(), terrain=new T.Group();
  const part=(shape,c,x,y,z,w,h,d)=>kit.part(terrain,shape,c,x,y,z,w,h,d);
  const tile=(x,z)=>{
    const row=Math.round(z/32),col=Math.round(x/32);
    return stops[Math.max(0,Math.min(5,row))*6+Math.max(0,Math.min(5,col))];
  };
  const bronze='#dba94f',red='#ac3b38',wood='#996342';
  for(const s of stops){
    const {x,z,index:i}=s, biome=Math.floor(i/6);
    part('island','#ccad7b',x,-1.05,z,31,2.4,31);
    part('pole',['#a6c879','#a7c487','#c4ce7d','#b6d394','#d6d68f','#aace86'][biome],x,.02,z,30,.35,30);
    part('pole','#e7cfa0',x,.22,z,12,.14,12);
    if(i%6<5)part('box',wood,x+16,.13,z,13,.45,3.6);
    if(i<30)part('box',wood,x,.13,z+16,3.6,.45,13);
    // A timber pavilion with stepped, tiled roofs and lifted golden finials.
    const px=x-4,pz=z-5;
    part('box','#ddbf91',px,.46,pz,6,.58,4.7);
    for(const side of [-1,1])for(const end of [-1,1]){
      part('pole',red,px+2.35*side,2,pz+1.65*end,.38,3.1,.38);
      part('cone',bronze,px+3.35*side,4.07,pz+2.35*end,.33,.88,.33).rotation.z=-side*.43;
    }
    part('roof',i%3===0?'#19736b':'#ad493b',px,3.8,pz,7.7,1.34,5.7);
    part('roof','#e9b858',px,3.28,pz,7.95,.18,5.95);
    part('roof','#943b39',px,4.8,pz,4.7,.86,3.7);
    part('box',bronze,px,5.28,pz,2.05,.16,.25);
    for(const side of [-1,1]){
      part('orb','#e94f3f',px+side*2,2.84,pz+1.72,.68,.82,.68);
      part('pole',bronze,px+side*2,2.27,pz+1.72,.12,.34,.12);
    }
    for(let n=0;n<6;n++){
      const a=2.5+n*.84+i*.19,tx=x+11*Math.cos(a),tz=z+11*Math.sin(a);
      if(Math.abs(tx-x)<2||Math.abs(tz-z)<2)continue;
      part('pole',wood,tx,1.1,tz,.55,2.4,.55);
      part('rock',n%2?'#5b9c70':'#428767',tx,3,tz,3.2,3.9,3);
      part('rock','#82b66d',tx+.65,3.8,tz,2,2.7,2);
    }
    if(biome===4 || biome===5){
      part('island','#824f34',x+11,.45,z+10,2.2,1,6);
      part('pole',wood,x+11,2.3,z+10,.16,4,.16);
      part('roof','#f5d895',x+11,2.75,z+10,.15,2.8,3);
    }else{
      for(let n=0;n<3;n++)part('rock',['#599489','#74a38b','#97b890'][n],x+8+n,1,z-10+n*1.4,5-n*.5,7-n,5);
    }
    dressTrail(part,s);
    const npc=kit.person({form:i%2?'nam':'nu',coat:['#307c78','#b73646','#815587'][i%3],hat:'khan'});
    npc.position.set(x,.32,z-1);terrain.add(npc);
    part('gem',bronze,x,3.42,z-1,.57,.83,.57);
    part('box','#97512e',x+6,.72,z+4,1.65,.96,1.1);
    part('roof',bronze,x+6,1.32,z+4,1.86,.47,1.38);
    part('box',bronze,x+6,.84,z+4.56,.28,.53,.06);
  }
  // Batch static scenery by shared geometry and material.
  terrain.updateMatrixWorld(true);
  const batches=new Map();
  terrain.traverse(o=>{if(!o.isMesh)return;const zone=tile(o.matrixWorld.elements[12],o.matrixWorld.elements[14]);
    const key=zone.index+':'+o.geometry.uuid+o.material.uuid;
    if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o);});
  batches.forEach(items=>{const first=items[0],m=new T.InstancedMesh(first.geometry,first.material,items.length);
    items.forEach((o,j)=>m.setMatrixAt(j,o.matrixWorld));m.receiveShadow=true;m.castShadow=true;scene.add(m);});
  kit.part(scene,'box','#63bcb7',80,-1.37,80,440,.25,440);
  const hero=kit.person(avatar),dragon=kit.dragon();scene.add(hero,dragon);
  const tokens=stops.map(s=>{const t=kit.part(scene,'gem','#f7bb47',s.x-5,1.3,s.z+5,.9,1.4,.9);return t;});
  const shadow=kit.part(scene,'orb','#887d54',0,.32,0,1.25,.06,.92);
  const keys=new Set();let dest=null,near=null,current=null,last=0,frame=0,clock=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function travel(s){hero.position.set(s.x,.33,s.z+2);dragon.position.copy(hero.position);camera.position.copy(hero.position).add(new T.Vector3(0,16,20));dest=null;near=undefined;keys.clear();}
  travel(initial);
  const observer=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();});
  observer.observe(host);host.appendChild(renderer.domElement);
  const walkable=(x,z)=>{const s=tile(x,z),dx=Math.abs(s.x-x),dz=Math.abs(s.z-z);
    if(dx*dx+dz*dz<200)return true;
    return x>=0&&x<=160&&dz<1.65 || z>=0&&z<=160&&dx<1.65;};
  const blocked=(x,z)=>{const s=tile(x,z);return Math.abs(x-s.x+4)<2.9&&Math.abs(z-s.z+5)<2.25;};
  function key(e,down){if(api.current.paused || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    const k=e.key.toLowerCase();if(['a','w','s','d','arrowup','arrowdown','arrowleft','arrowright','e'].includes(k)){e.preventDefault();if(down){keys.add(k);if(k==='e'&&!e.repeat&&near)api.current.interact(near);}else keys.delete(k);}}
  const kd=e=>key(e,true),ku=e=>key(e,false),clear=()=>keys.clear();
  window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);window.addEventListener('blur',clear);
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),-.32);
  function point(e){if(api.current.paused)return;const r=host.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
    dest=ray.ray.intersectPlane(plane,new T.Vector3());}
  renderer.domElement.addEventListener('pointerdown',point);
  const cameraGoal=new T.Vector3(),dragonGoal=new T.Vector3();
  function tick(now){
    frame=requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;
    const p=hero.position;
    let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
    let dz=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
    if(api.current.paused){dx=dz=0;keys.clear();dest=null;}
    if(dx||dz)dest=null;
    if(dest){dx=dest.x-p.x;dz=dest.z-p.z;if(Math.hypot(dx,dz)<.2){dest=null;dx=dz=0;}}
    const len=Math.hypot(dx,dz);
    if(len){const step=Math.min(7.5*dt,dest?len:Infinity),nx=p.x+dx/len*step,nz=p.z+dz/len*step;
      if(walkable(nx,nz)&&!blocked(nx,nz)){p.x=nx;p.z=nz;}else dest=null;
      hero.rotation.y=Math.atan2(dx,dz);}
    p.y=.34+(!reduced&&len?.09*Math.abs(Math.sin(clock*14)):0);
    shadow.position.set(p.x,.32,p.z);
    dragon.position.lerp(dragonGoal.set(p.x+1.25,1.94+(reduced?0:.16*Math.sin(clock*3)),p.z+.55),1-Math.exp(-dt*5));
    dragon.rotation.y=hero.rotation.y*.5;
    camera.position.lerp(cameraGoal.set(p.x,15.5,p.z+19),1-Math.exp(-dt*6));
    camera.lookAt(p.x,1.25,p.z-1);
    const s=tile(p.x,p.z);if(current!==s){current=s;api.current.onStop(s);
      sun.position.set(s.x-18,34,s.z+14);sun.target.position.set(s.x,0,s.z);
      renderer.shadowMap.needsUpdate=true;
    }
    const token=tokens[s.index];token.visible=!api.current.items.includes(s.id);token.rotation.y=reduced?0:clock;
    const kind=Math.hypot(p.x-s.x,p.z-s.z+1)<3.8?'npc':Math.hypot(p.x-s.x-6,p.z-s.z-4)<2.8?'chest':token.visible&&Math.hypot(p.x-s.x+5,p.z-s.z-5)<2.6?'item':null;
    if(near!==kind){near=kind;api.current.onNear(kind);}
    renderer.render(scene,camera);
  }
  frame=requestAnimationFrame(tick);
  return {travel,dispose(){cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('blur',clear);renderer.domElement.removeEventListener('pointerdown',point);scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();});kit.dispose();sun.shadow.dispose();renderer.dispose();renderer.domElement.remove();}};
}

