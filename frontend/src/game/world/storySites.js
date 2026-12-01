import { getNpcAnchor } from '../content/npcAnchors.js';

export const storySites = [
  { id:'hanoi', x:-4.6, z:-5.7, title:'Hà Nội · Sân ngói của An Nhiên' },
  { id:'danang', x:5.2, z:5.5, title:'Đà Nẵng · Bàn hải đồ của Hải An' },
  { id:'saigon', x:8.4, z:9, title:'Gia Định · Góc bưu ảnh của Minh Khang' },
];

const siteAnchors = [
  ['hill_gate', -1.35, -0.05],
  ['east_cove', 1.35, 0.05],
  ['south_market', 1.35, -0.05],
];

export const STORY_SITES_V2 = storySites.map((site, i) => {
  const [anchorId, dx, dz] = siteAnchors[i];
  const anchor = getNpcAnchor(anchorId, 'v2');
  return { ...site, x: anchor.x + dx, z: anchor.z + dz };
});

export const PRESS_POSITION_V2 = { x: -10.4, z: -5.6 };

// All pieces go into the harbor's existing baked geometry and shared material.
export function dressStorySites(add, surface, sites = storySites) {
  for (const site of sites) {
    const y=surface(site.x,site.z);
    const place=(kind,color,x,h,z,w,height,d,rx=0,ry=0,rz=0)=>
      add(kind,color,site.x+x,y+h,site.z+z,w,height,d,rx,ry,rz);
    const wood='#825d46', paper='#f2e4c8', ink='#564940', bronze='#ae8d52';
    for(const side of [-1,1])for(const end of [-1,1])
      place('box',wood,side*.99,.36,end*.37,.13,.72,.14);
    place('box','#ae8057',0,.76,0,2.36,.15,1.06);
    if(site.id==='hanoi'){
      // Terracotta pan tiles and a rubbing of the ridge ornament on dó paper.
      // Lacquered timber rack with a pair of upturned ridge finials.
      for(const s of [-1,1]){
        place('round','#974c40',s*1.03,1.36,-.42,.106,1.2,.106);
        place('box','#b17a55',s*1.08,2.11,-.42,.39,.095,.31,0,0,s*.26);
      }
      place('box','#8b4d3b',0,2,-.42,2.29,.13,.35);
      for(let i=0;i<5;i++)place('round',i%2?'#a85c43':'#b66b4b',-.78+i*.18,.89,-.04,.21,.68,.22,Math.PI/2);
      place('box',paper,.61,.85,.1,.76,.022,.59,0,-.12);
      for(let i=0;i<4;i++)place('box','#986347',.46+i*.095,.867,.09,.05,.018,.25-i*.04,0,i*.28);
      place('taper','#9c4940',-.72,1.03,-.31,.19,.28,.17);
    }else if(site.id==='danang'){
      place('box',paper,-.27,.854,0,1.37,.033,.72);
      for(const x of [-.94,.40])place('round','#c5a780',x,.886,0,.088,.76,.088,Math.PI/2);
      for(let i=0;i<9;i++)place('box','#668c84',-.82+i*.134,.876,.065*Math.sin(i*.84),.168,.012,.036,0,-.34*Math.cos(i*.84));
      place('round',bronze,.76,.89,.04,.48,.099,.48);
      place('round','#ece1bb',.76,.949,.04,.38,.028,.38);
      place('box','#8e3234',.76,.971,.04,.044,.023,.28,0,.54);
      place('round',wood,.98,1.34,-.4,.071,1.05,.071);
      place('box','#597e79',.81,1.66,-.40,.32,.19,.032);
    }else{
      for(const side of [-1,1])place('round',wood,side*1.02,1.32,-.33,.082,1.10,.082);
      place('box','#ad9264',0,1.78,-.33,2.13,.031,.031);
      for(let i=0;i<3;i++){
        const x=(i-1)*.62;
        place('box',paper,x,1.51,-.32,.54,.46,.033,0,0,(i-1)*.05);
        place('box',['#bc9881','#91a59a','#c5a072'][i],x,1.53,-.291,.447,.286,.018);
        for(let j=0;j<=i+1;j++)place('box',ink,x-.11+j*.061,1.49,-.274,.052,.082+.11*Math.abs(Math.sin(i+j)),.014);
        place('box','#947952',x,1.75,-.289,.05,.11,.052);
      }
      // The scalloped edge casts a striped shadow across the hanging postcards.
      for(let j=0;j<13;j++){
        const fabric=j%2?'#e2cba1':'#967260';
        place('box',fabric,-1.03+j*.172,1.94,-.22,.174,.05,.58,.16);
        place('jar',fabric,-1.03+j*.172,1.87,.065,.173,.13,.041);
      }
      place('box','#884940',.57,.899,.13,.57,.11,.44,0,.1);
    }
  }
}
