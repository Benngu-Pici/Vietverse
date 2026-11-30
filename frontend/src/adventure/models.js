import * as T from 'three';

export function workshop() {
  const shapes = {
    box:new T.BoxGeometry(), orb:new T.SphereGeometry(.5,10,7),
    rock:new T.IcosahedronGeometry(.58,0), pole:new T.CylinderGeometry(.5,.5,1,10),
    cone:new T.ConeGeometry(.5,1,8), roof:new T.CylinderGeometry(.25,.68,1,4).rotateY(Math.PI/4),
    island:new T.CylinderGeometry(.5,.45,1,12), gem:new T.OctahedronGeometry(.55),
  };
  const mats = new Map();
  function part(parent,shape,color,x,y,z,w,h,d) {
    if(!mats.has(color)) mats.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.84}));
    const m=new T.Mesh(shapes[shape],mats.get(color));
    m.position.set(x,y,z); m.scale.set(w,h,d); parent.add(m); return m;
  }
  function person({form='nam',coat='#bd3542',hat='non'}={}) {
    const g=new T.Group(), skin='#eab28a', hair='#362528';
    for(const x of [-.22,.22]){
      part(g,'pole','#31374a',x,.43,0,.32,.82,.38);
      part(g,'orb','#453129',x,.14,.08,.4,.26,.56);
      part(g,'orb',coat,x*2.1,1.35,0,.3,.7,.32);
      part(g,'orb',skin,x*2.2,1.03,.07,.23,.28,.24);
    }
    part(g,'island',coat,0,1.16,0,form==='nu'?1:.86,1.1,.67);
    part(g,'pole','#e6ad4b',0,1.18,0,.88,.13,.69);
    part(g,'orb',skin,0,1.99,0,.83,.93,.77);
    part(g,'orb',hair,0,2.27,-.05,.87,.5,.8);
    if(form==='nu')part(g,'orb',hair,0,1.79,-.31,.78,.96,.39);
    for(const x of [-.16,.16])part(g,'orb',hair,x,2.01,.35,.086,.11,.065);
    if(hat==='non')part(g,'cone','#f8d792',0,2.52,0,1.52,.52,1.52);
    if(hat==='khan')part(g,'pole',coat,0,2.36,0,.98,.25,.88);
    return g;
  }
  function dragon(){
    const g=new T.Group(), pink='#ff9daa',cream='#ffe3bf';
    part(g,'orb',pink,0,0,0,1.12,1.24,1);
    part(g,'orb',cream,0,-.12,.34,.8,.83,.45);
    part(g,'orb',pink,0,.69,.08,1.39,1.12,1.04);
    part(g,'orb',cream,0,.52,.49,.85,.44,.45);
    part(g,'orb','#a63346',0,.67,.72,.23,.14,.12);
    for(const side of [-1,1]){
      part(g,'orb','#402337',side*.29,.79,.52,.14,.19,.1);
      part(g,'orb','#fff6d7',side*.29-.018,.82,.566,.05,.06,.03);
      part(g,'cone','#76d6d9',side*.42,1.34,-.06,.27,.6,.28).rotation.z=-side*.32;
      part(g,'rock','#ef778c',side*.65,.73,-.02,.5,.29,.37);
      part(g,'orb',pink,side*.54,-.02,.06,.31,.45,.33);
      part(g,'orb',pink,side*.27,-.52,.15,.41,.28,.48);
    }
    for(let j=0;j<3;j++)part(g,'cone','#ffac42',(j-1)*.16,1.26,.14,.26,.42+j*.09,.29).rotation.z=-.38;
    part(g,'pole','#5679ba',0,.33,0,.91,.19,.86);
    for(let j=0;j<6;j++)part(g,'orb',pink,.11*j,-.34+.029*j*j,-.29-j*.19,.51-j*.055,.51-j*.055,.53-j*.045);
    part(g,'gem','#f06480',.62,.61,-1.32,.37,.71,.42);
    return g;
  }
  return {part,person,dragon,dispose(){Object.values(shapes).forEach(g=>g.dispose());mats.forEach(m=>m.dispose());}};
}

