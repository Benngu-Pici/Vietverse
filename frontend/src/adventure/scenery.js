// Small silhouettes that distinguish the six trails at camera distance.
export function dressTrail(part,s) {
  const {x,z,index}=s, row=Math.floor(index/6), dark='#8e4836', gold='#f0bc68';
  const put=(shape,color,dx,y,dz,w,h,d)=>part(shape,color,x+dx,y,z+dz,w,h,d);
  // A festival standard and stepping stones lead towards the storyteller.
  put('pole',dark,2.9,2.75,-3,.18,5.35,.18);
  for(const [size,color] of [[1.85,'#b94539'],[1.55,gold],[1.19,'#327a78'],[.87,'#f7df98'],[.58,'#b83a36']]){
    put('box',color,3.84,4.46,-3+(1.86-size)*.07,size,size,.065);
  }
  for(let j=0;j<5;j++)put('island','#c9b69b',1.7+j*.8,.25,.5+j*.58,1.08,.17,.65).rotation.y=j*.45;
  for(let j=0;j<6;j++){
    const a=j*1.04;
    put('rock','#71964d',-6+Math.cos(a),.61,4+Math.sin(a),.7,.75,.62);
    put('rock',j%2?'#f9d276':'#efaaa7',-6+Math.cos(a),.98,4+Math.sin(a),.4,.27,.42);
  }
  if(row===0 || row===3){
    // Red timber gate with a pierced upper gallery.
    for(const dx of [-1,1]){
      put('box','#e2c59c',7.1+dx*1.6,.55,-4,1,.7,.95);
      put('box',dark,7.1+dx*1.6,2.2,-4,.56,3.4,.56);
    }
    put('box','#b74737',7.1,3.65,-4,4.4,.82,.8);
    put('box',gold,7.1,3.65,-3.57,1.65,.48,.08);
    put('roof','#a54230',7.1,4.45,-4,5.7,.9,2.5);
    for(let j=0;j<4;j++)put('box',dark,5.9+j*.8,4.98,-4,.16,.68,.35);
    put('roof','#546f69',7.1,5.51,-4,3.95,.63,1.84);
  }else if(row===1 || row===2){
    for(let j=0;j<4;j++){
      put('island','#ac884d',7.5+j*.33,.6+j*.43,-4,7-j*1.4,.78,6.5-j*1.32);
      put('pole',j%2?'#cdc468':'#99b966',7.5+j*.33,1+j*.43,-4,7-j*1.4,.12,6.5-j*1.32);
    }
  }else if(s.id==='QĐHS'||s.id==='QĐTS'){
    put('island','#e4cdaa',7.4,.6,-4,3.7,.9,3.7);
    for(let j=0;j<5;j++)put('pole',j%2?'#b94840':'#fff2d5',7.4,1.55+j,-4,1.8-.13*j,1,1.8-.13*j);
    put('pole',gold,7.4,6.36,-4,1.65,.7,1.65);
    put('cone','#b94b3b',7.4,7.05,-4,2.25,.75,2.25);
  }else{
    for(let j=0;j<3;j++){
      const bx=5.5+j*1.35,bz=-4.2+j*.55;
      put('island','#a97442',bx,.67,bz,1.7,.87,1.7);
      put('orb',j%2?'#d79a3d':'#8ba959',bx,1.2,bz,1.55,.64,1.55);
    }
    for(const dx of [5,9])put('pole',dark,dx,1.9,-5,.2,3.55,.2);
    put('roof','#da8d44',7,3.68,-5,5.1,.95,3.35);
  }
  for(let j=0;j<7;j++){
    const t=j*1.72+10.7;
    if(index%6<5)put('box','#c4905d',t,.391,0,.09,.05,3.63);
    if(index<30)put('box','#c4905d',0,.391,t,3.63,.05,.09);
    if(j%2===0)for(const side of [-1,1]){
      if(index%6<5)put('pole',dark,t,.68,1.64*side,.19,1.05,.19);
      if(index<30)put('pole',dark,side*1.64,.68,t,.19,1.05,.19);
    }
  }
}

