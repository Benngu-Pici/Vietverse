import provinces from '../../../exports/explore-provinces.json';
import maps from '../../../exports/maps-npcs.json';

// Six trails in a continuous, illustrated world. The layout is a game board.
const trails = [
  ['VNHN','BN_BG','HY_TB','HP_HD','VN13','VN09'],
  ['PT_VP_HB','TN_BK','TQ_HG','VN04','LC_YB','VN01'],
  ['VN71','VN05','NB_NĐ_HN','VN21','VN22','VN23'],
  ['QT_QB','VN26','ĐN_QN','QN_KT','GL_BĐ','ĐL_PY'],
  ['QĐHS','QĐTS','KH_NT','LĐ_ĐN_BT','ĐN_BP','TN_LA'],
  ['HCM_BRVT_BD','ĐT_TG','VL_BT_TV','CT_ST_HG','AN_KG','CM_BL'],
];
const keepers = Object.values(maps).flatMap(m => m.npcs.filter(n => n.talk && n.quiz?.length).map(n => [m.provinces[0], n]));
const legacy = Object.fromEntries(keepers);
const clueWords = [
  'Tràng An','liền anh','Tiên Dung','Thủy Nguyên','soọng cọ','xuống đồng',
  'Hùng Vương','Tân Cương','gieo hạt','đàn tính','thổ cẩm','cầu phúc',
  'múa xòe','người Thái','diễn xuất','mặt nạ','lao động','tự sự',
  'cầu ngư','triều đình Nguyễn','Ngũ Hành Sơn','người hô hiệu','thượng võ','nhà dài',
  'khao lề thế lính','cầu bình an','Nha Trang','lễ mừng lúa mới','màu men','1926',
  'thờ Mẫu','đờn ca tài tử','đàn kìm','cây bẹo','âm lịch','ngẫu hứng',
];
const guides = ['Người chép sử','Người giữ hội','Người kể chuyện','Người giữ bến','Người sưu tầm','Người dẫn đường'];
export const stops = trails.flat().map((id,i) => {
  const p = provinces[id], npc = legacy[p.name];
  const culture = p.culture[0], history = p.history[0];
  const word = clueWords[i];
  const line = culture.text.split(/(?<=[.!?])\s+|\n/).find(s=>s.toLocaleLowerCase('vi').includes(word.toLocaleLowerCase('vi')));
  if (!line) throw new Error('Thiếu manh mối Explore: '+id);
  const gap = line.replace(new RegExp(word,'ig'),'_____');
  const options = [clueWords[(i+11)%36],clueWords[(i+22)%36]];
  options.splice(i%3,0,word);
  const historyOptions = [trails.flat()[(i+7)%36], trails.flat()[(i+14)%36]].map(k=>provinces[k].history[0].title);
  historyOptions.splice((i+1)%3,0,history.title);
  const quiz = npc?.quiz || [
    {q:'Khôi phục dòng ghi chép: “'+gap+'”', options, correct:i%3, explain:line},
    {q:'Trang lịch sử nào thuộc hồ sơ '+p.name+' trong Explore?',options:historyOptions,correct:(i+1)%3,explain:history.text.split(/(?<=[.!?])\s+/)[0]},
  ];
  return {id,name:p.name,npc:npc?.name || guides[i%6],intro:npc?.talk?.nodes[0]?.text.split(/(?<=[.!?])\s+/).slice(0,2).join(' ') || 'Gió đã xóa một dòng trong sổ làng. Bạn đọc lại trang văn hóa rồi giúp tôi điền vào chỗ trống nhé.',talk:npc?.talk,quiz,culture,history,word,x:(i%6)*32,z:Math.floor(i/6)*32,index:i};
});

