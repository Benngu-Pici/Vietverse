import React,{useEffect,useRef} from 'react';
import * as T from 'three';
import {workshop} from './models';

export const defaultLook={form:'nam',coat:'#bd3542',hat:'non'};
export default function Wardrobe({look=defaultLook,onChange}){
  const box=useRef(null);
  useEffect(()=>{
    const host=box.current;let r;
    try{r=new T.WebGLRenderer({alpha:true,antialias:true});}catch{return;}
    const kit=workshop(),s=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,20);
    const model=kit.person(look);model.rotation.y=.35;s.add(model,new T.HemisphereLight(0xfff4de,0xc9b29b,2.1));
    const light=new T.DirectionalLight(0xffedd1,2);light.position.set(3,6,4);s.add(light);
    camera.position.set(0,2,5.8);camera.lookAt(0,1.4,0);
    r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(148,148);host.appendChild(r.domElement);r.render(s,camera);
    return ()=>{kit.dispose();r.dispose();r.domElement.remove();};
  },[look]);
  const field=(key,label,options)=><label>{label} <select value={look[key]} onChange={e=>onChange({...look,[key]:e.target.value})}>{options.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>;
  return <section style={{background:'#fff5df',color:'#4d3027',borderRadius:18,padding:20,display:'flex',alignItems:'center',gap:20,flexWrap:'wrap'}}><div ref={box}/><div><h2>Nhân vật phiêu lưu 3D</h2><div style={{display:'flex',gap:14,flexWrap:'wrap'}}>{field('form','Dáng',[['nam','Nam'],['nu','Nữ']])}{field('coat','Áo dài',[['#bd3542','Đỏ son'],['#edb640','Vàng nghệ'],['#fff1d4','Trắng ngà'],['#318079','Xanh ngọc']])}{field('hat','Phụ kiện',[['non','Nón lá'],['khan','Khăn đóng'],['toc','Tóc tự nhiên']])}</div></div></section>;
}

