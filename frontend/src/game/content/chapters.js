import { provinceData } from '../../utils/provinces.js';
import VV from '../../utils/vvLearn.js';
import { CARD_CATALOG } from './cardCatalog.js';
import { getSealCard } from './sealCards.js';

const SEAL_SOURCES = {
  the1: 'Gõ đúng nhịp Trống Đồng Cộng Hưởng ở Làng Bến.',
  the2: 'Mở Đại Rương Di Sản ở Làng Bến.',
  the3: 'Thắp ba Trụ Đèn Đá Bắc ở Đồi Trúc.',
  the4: 'Soi Đèn Lồng vào khóa Rương Mặt Nạ Hát Bội ở Hải Đăng Đông.',
  the5: 'Hoàn thành Đua Thuyền Hoa Đăng hoặc theo Đom Đóm Dẫn Đường ở Chợ Nổi.',
  the6: 'Mở Đại Rương Di Sản ở Đồi Trúc.',
  the7: 'Thỉnh ấn tại Miếu Cổ Rồng Lạc Hồng sau khi sương tan.',
};

export const HERITAGE_SEALS = CARD_CATALOG.filter(({ seal }) => seal >= 1 && seal <= 7)
  .sort((a, b) => a.seal - b.seal)
  .map((card) => ({ ...card, source: SEAL_SOURCES[card.id] }));
export const MIST_SHRINE_SEAL = 'the7';
export const MIST_SEALS_REQUIRED = 4;

export function countHeritageSeals(seals) {
  return HERITAGE_SEALS.filter(({ id }) => seals?.[id] === true).length;
}

export function canAccessMistIsland(progress) {
  return progress.lighthouseLit === true && countHeritageSeals(progress.placedSeals) >= MIST_SEALS_REQUIRED;
}

export function mistProgressText(progress) {
  const placed = Math.min(countHeritageSeals(progress.placedSeals), MIST_SEALS_REQUIRED);
  return `Hải Đăng Đông ${progress.lighthouseLit === true ? 'đã sáng' : 'chưa sáng'} + ${placed}/${MIST_SEALS_REQUIRED} Mảnh Ấn đã đặt`;
}

export const PRESS_STATION = {
  id: 'press',
  x: -5.0,
  z: -6.75,
  title: 'Xưởng In Bản Sắc · Vietverse',
};

export const CHAPTERS = [
  {
    id: 'hanoi',
    code: '01',
    provinceId: 'VNHN',
    provinceName: 'TP Hà Nội',
    regionLabel: 'Hoàng thành Thăng Long',
    cardTitle: 'Chiếu Dời Đô · Thăng Long',
    cardSubtitle: 'Mốc 1010 & Lớp Di Sản Nghìn Năm',
    seal: 1,
    cardImage: getSealCard(1).image,
    cardThumb: getSealCard(1).thumb,
    npc: {
      name: 'An Nhiên',
      role: 'Người chép sử Hoàng thành',
      x: -3.25,
      z: -5.65,
      facing: 0.35,
      coat: '#2e6b5b',
      accent: '#e6cfa3',
      prop: 'book',
      greeting: 'Bản thuyết minh Thăng Long của mình bị Sương Lãng Quên làm lẫn mốc năm… Bạn giúp mình kiểm chứng nhé?',
    },
    nightClue: {
      title: 'Vân Ngói Cổ Hoàng Thành',
      detail: 'Hoa văn lá đề trên bản dập cho thấy Hoàng thành có nhiều tầng kiến trúc nối tiếp qua các triều đại, không phải mọi hiện vật đều thuộc riêng năm 1010.',
    },
    restoreTitle: 'Xưởng In Bừng Sáng Đỏ Son',
    restoreDesc: 'Đèn lồng sơn mài và cờ hội Vietverse thắp sáng Xưởng In; vảy Rồng Hồng rực rỡ sắc màu trở lại.',
    storyBeats: [
      {
        speaker: 'An Nhiên',
        text: 'Chào bạn! Sương Lãng Quên vừa trôi qua bàn ngói, làm bản nháp thuyết minh Hoàng thành Thăng Long bị ghép nhầm chi tiết giữa hai triều vua.',
      },
      {
        speaker: 'Rồng Hồng Vietverse',
        text: 'Đừng lo! Lịch sử không chỉ là nhớ một con số — ta phải đặt đúng người, đúng mốc và đúng nguồn. Nếu bật Đêm Đèn Lồng (N) soi bản dập ngói, bạn còn thấy thêm bằng chứng khảo cổ đấy!',
      },
    ],
    // Unique Challenge 1: Bắt Lỗi Sử Gia (Click the 2 corrupted tokens in the draft)
    mechanic: {
      type: 'proofread',
      title: 'Thử thách 1 · Bắt Lỗi Sử Gia',
      instruction: 'Bản nháp của An Nhiên có 2 chi tiết bị Sương Lãng Quên tráo đổi từ mốc năm 1054. Hãy nhấp chọn đúng 2 cụm từ sai để hiệu đính:',
      segments: [
        { id: 's0', text: '“Vào năm ', clickable: false },
        { id: 'y1010', text: '1010', clickable: true, wrong: false, note: 'Đúng — năm 1010 là mốc ban Chiếu dời đô.' },
        { id: 's1', text: ', vua ', clickable: false },
        { id: 'king', text: 'Lý Thánh Tông', clickable: true, wrong: true, fix: 'Lý Thái Tổ (Lý Công Uẩn)', note: 'Bị nhầm! Lý Thánh Tông gắn với mốc 1054; người dời đô năm 1010 là Lý Thái Tổ.' },
        { id: 's2', text: ' quyết định dời đô từ ', clickable: false },
        { id: 'hoalu', text: 'Hoa Lư về Đại La', clickable: true, wrong: false, note: 'Đúng — kinh đô chuyển từ Hoa Lư ra thành Đại La rồi đổi tên Thăng Long.' },
        { id: 's3', text: ', khi quốc hiệu nước ta đang là ', clickable: false },
        { id: 'nation', text: 'Đại Việt', clickable: true, wrong: true, fix: 'Đại Cồ Việt', note: 'Bị nhầm! Năm 1010 quốc hiệu vẫn là Đại Cồ Việt; đến năm 1054 mới đổi thành Đại Việt.' },
        { id: 's4', text: '.”', clickable: false },
      ],
      dragonHint: 'Gợi ý từ Rồng Hồng: Hãy phân biệt hai mốc 1010 và 1054 trong hồ sơ Hà Nội trên Vietverse Explore — vị vua đầu triều Lý và tên nước năm 1010 đều đã bị tráo sang mốc 1054!',
    },
    quiz: [
      {
        q: 'Vị vua nào quyết định dời đô từ Hoa Lư về Đại La năm 1010?',
        options: ['Lý Thánh Tông', 'Lý Thái Tổ', 'Gia Long', 'Minh Mạng'],
        correct: 1,
        explain: 'Lý Thái Tổ (Lý Công Uẩn) ban Chiếu dời đô năm 1010. Lý Thánh Tông gắn với mốc đổi quốc hiệu Đại Việt năm 1054.',
        hint: 'Gợi ý Rồng Hồng: Đây là vị vua sáng lập nhà Lý, tên húy là Lý Công Uẩn.',
      },
      {
        q: 'Năm 1010, khi dời đô về Thăng Long, quốc hiệu nước ta là gì?',
        options: ['Đại Việt', 'Đại Nam', 'Đại Cồ Việt', 'Vạn Xuân'],
        correct: 2,
        explain: 'Năm 1010 quốc hiệu vẫn là Đại Cồ Việt; phải tới năm 1054 đời Lý Thánh Tông mới đổi thành Đại Việt.',
        hint: 'Gợi ý Rồng Hồng: Quốc hiệu cũ từ thời Đinh – Tiền Lê gồm ba chữ, giữ nguyên suốt hơn 40 năm đầu thời Lý.',
      },
      {
        q: 'Đối tượng được UNESCO ghi danh Di sản Thế giới năm 2010 tại Hà Nội là gì?',
        options: ['Toàn bộ thành phố Hà Nội', 'Khu trung tâm Hoàng thành Thăng Long – Hà Nội', 'Chỉ riêng nền điện Kính Thiên', 'Kinh đô Hoa Lư và Đại La'],
        correct: 1,
        explain: 'Hồ sơ UNESCO năm 2010 ghi danh Khu trung tâm Hoàng thành Thăng Long – Hà Nội, nổi bật với các tầng di tích khảo cổ liên tục tại 18 Hoàng Diệu.',
        hint: 'Gợi ý Rồng Hồng: Không phải cả thành phố, cũng không chỉ một tòa nhà — mà là khu trung tâm di tích lịch sử.',
      },
    ],
    exploreUrl: VV.learnUrl('/explore', { provinces: ['TP Hà Nội'] }),
  },
  {
    id: 'danang',
    code: '02',
    provinceId: 'ĐN_QN',
    provinceName: 'TP Đà Nẵng',
    regionLabel: 'Mặt trận Đà Nẵng 1858–1860',
    cardTitle: 'Hải Đồ Phòng Tuyến Đà Nẵng',
    cardSubtitle: 'Ý Chí Giữ Bờ Cõi 1858–1860',
    seal: 3,
    cardImage: getSealCard(3).image,
    cardThumb: getSealCard(3).thumb,
    npc: {
      name: 'Hải An',
      role: 'Người giữ hải đồ cửa biển',
      x: 6.55,
      z: 5.55,
      facing: -0.75,
      coat: '#2c4c63',
      accent: '#d6bc8b',
      prop: 'scroll',
      greeting: 'Tấm hải đồ 1858 bị sương làm mờ 3 tọa độ quan trọng. Bạn cùng mình đối chiếu lại sự thật mặt trận Đà Nẵng nhé!',
    },
    nightClue: {
      title: 'Nét Chú Giải Nếp Gấp Hải Đồ',
      detail: 'Đường nét ẩn dọc nếp gấp hải đồ chỉ rõ phòng tuyến bao vây của Nguyễn Tri Phương đã chặn đứng kế hoạch đánh nhanh thắng nhanh hướng về kinh đô Huế.',
    },
    restoreTitle: 'Thuyền Buồm Cổ Cập Bến',
    restoreDesc: 'Một chiếc thuyền buồm gỗ cánh nâu cổ kính cập bến phía tây sông, khôi phục tuyến giao thương Bến Vạn Sắc.',
    storyBeats: [
      {
        speaker: 'Hải An',
        text: 'Mình đang dựng góc triển lãm về trận chiến Đà Nẵng 1858–1860. Có người từng nghĩ tàu chiến mạnh sẽ nhanh chóng chiếm được đất liền — nhưng lịch sử đã chứng minh điều ngược lại!',
      },
      {
        speaker: 'Rồng Hồng Vietverse',
        text: 'Bạn có thể chèo thuyền nan dọc sông ngắm bến, rồi bật Đêm Đèn Lồng (N) soi vào hải đồ trên bàn Hải An để đọc nếp gấp bí mật trước khi giải mật nhé!',
      },
    ],
    // Unique Challenge 2: Giải Mật Hải Đồ 1858 (Pair 3 map pins with 3 factual annotations)
    mechanic: {
      type: 'match',
      title: 'Thử thách 2 · Giải Mật Hải Đồ 1858',
      instruction: 'Hãy chọn đúng thẻ sự kiện để khôi phục 3 vị trí bị mờ trên hải đồ mặt trận Đà Nẵng:',
      slots: [
        { id: 'open', label: 'Điểm 1 · Ngày 1/9/1858 (Cửa biển Đà Nẵng)', answer: 'coalition' },
        { id: 'defense', label: 'Điểm 2 · Phòng tuyến đất liền hướng về Huế', answer: 'strategy' },
        { id: 'end', label: 'Điểm 3 · Tháng 3/1860 (Kết cục mặt trận)', answer: 'retreat' },
      ],
      cards: [
        { id: 'strategy', text: 'Nguyễn Tri Phương tổ chức phòng thủ kiên cường với kế “vườn không nhà trống”.' },
        { id: 'retreat', text: 'Kế hoạch “đánh nhanh thắng nhanh” phá sản, liên quân buộc rút hết khỏi Đà Nẵng.' },
        { id: 'coalition', text: 'Liên quân Pháp – Tây Ban Nha nổ súng mở đầu cuộc tiến công vào Đà Nẵng.' },
      ],
      dragonHint: 'Gợi ý từ Rồng Hồng: Mở màn năm 1858 là liên quân Pháp – Tây Ban Nha; giữa trận là phòng tuyến vườn không nhà trống của Nguyễn Tri Phương; kết thúc tháng 3/1860 là cuộc rút quân.',
    },
    quiz: [
      {
        q: 'Lực lượng tiến công Đà Nẵng ngày 1/9/1858 gồm quân của những nước nào?',
        options: ['Pháp và Bồ Đào Nha', 'Anh và Tây Ban Nha', 'Pháp và Tây Ban Nha', 'Anh và Pháp'],
        correct: 2,
        explain: 'Tư liệu Explore xác định rõ đây là liên quân Pháp – Tây Ban Nha nổ súng tấn công cửa biển Đà Nẵng ngày 1/9/1858.',
        hint: 'Gợi ý Rồng Hồng: Ngoài thực dân Pháp còn có một vương quốc châu Âu trên bán đảo Iberia.',
      },
      {
        q: 'Ai được triều đình nhà Nguyễn cử chỉ huy mặt trận phòng thủ Đà Nẵng?',
        options: ['Nguyễn Hữu Cảnh', 'Nguyễn Tri Phương', 'Phan Thanh Giản', 'Trương Định'],
        correct: 1,
        explain: 'Nguyễn Tri Phương tổ chức hệ thống đồn lũy và chiến thuật “vườn không nhà trống”, giữ chân liên quân suốt hơn một năm rưỡi.',
        hint: 'Gợi ý Rồng Hồng: Vị danh tướng nổi tiếng gắn liền với phòng tuyến Liên Trì – Đà Nẵng (khác với Nguyễn Hữu Cảnh ở Gia Định).',
      },
      {
        q: 'Kinh đô nào là mục tiêu mà liên quân muốn gây sức ép khi chọn đánh Đà Nẵng?',
        options: ['Hoa Lư', 'Thăng Long', 'Huế', 'Gia Định'],
        correct: 2,
        explain: 'Đà Nẵng nằm gần kinh đô Huế của triều Nguyễn, nên liên quân định tạo bàn đạp đánh thẳng vào triều đình nhưng bất thành.',
        hint: 'Gợi ý Rồng Hồng: Kinh đô của triều Nguyễn nằm ngay phía bắc đèo Hải Vân.',
      },
    ],
    exploreUrl: VV.learnUrl('/explore', { provinces: ['TP Đà Nẵng'] }),
  },
  {
    id: 'saigon',
    code: '03',
    provinceId: 'HCM_BRVT_BD',
    provinceName: 'TP Hồ Chí Minh',
    regionLabel: 'Gia Định · Sài Gòn · TP.HCM',
    cardTitle: 'Bưu Ảnh Dòng Chảy Gia Định',
    cardSubtitle: 'Từ 1698 Đến Thành Phố Mang Tên Bác',
    seal: 6,
    cardImage: getSealCard(6).image,
    cardThumb: getSealCard(6).thumb,
    npc: {
      name: 'Minh Khang',
      role: 'Người sưu tầm bưu ảnh phương Nam',
      x: 7.05,
      z: 9.05,
      facing: 0.65,
      coat: '#8b4636',
      accent: '#efe0be',
      prop: 'postcards',
      greeting: 'Mấy tấm bưu ảnh Gia Định – Sài Gòn bị gió sương xáo trộn hết thứ tự rồi. Bạn sắp lại dòng thời gian cùng mình nhé!',
    },
    nightClue: {
      title: 'Dấu Bưu Điện Cổ Gia Định',
      detail: 'Dấu mực ẩn nhắc rằng trước mốc hành chính 1698, vùng đất phương Nam đã có cư dân sinh sống và khai phá từ lâu đời.',
    },
    restoreTitle: 'Hoa Đăng Sáng Dịu Khúc Sông',
    restoreDesc: 'Một dãy hoa đăng giấy dó thắp nến thả trôi lung linh dọc khúc sông Bến Vạn Sắc khi chiều buông và đêm xuống.',
    storyBeats: [
      {
        speaker: 'Minh Khang',
        text: 'Mình đang ghép bộ bưu ảnh lịch sử Sài Gòn – Gia Định. Nếu ghi “năm 1698 mới bắt đầu có người ở” là chưa chính xác đâu — 1698 là mốc tổ chức hành chính!',
      },
      {
        speaker: 'Rồng Hồng Vietverse',
        text: 'Mỗi bức bưu ảnh là một chương ký ức sống động của phương Nam. Xếp đúng dòng thời gian xong, ta mang bản khắc về Xưởng In Vietverse dập triện nhé!',
      },
    ],
    // Unique Challenge 3: Xếp Dòng Thời Gian Bưu Ảnh (Chronological ordering of 4 milestones)
    mechanic: {
      type: 'timeline',
      title: 'Thử thách 3 · Xếp Dòng Thời Gian Bưu Ảnh',
      instruction: 'Dùng nút mũi tên để sắp xếp 4 tấm bưu ảnh theo đúng thứ tự từ XƯA NHẤT (1) đến GẦN NHẤT (4):',
      correctOrder: ['pre1698', 'y1698', 'port', 'y1976'],
      initialOrder: ['y1698', 'y1976', 'pre1698', 'port'],
      items: {
        pre1698: { tag: 'Bưu ảnh A', text: 'Cư dân bản địa và lưu dân Việt sớm khai phá, tụ cư ven sông Đồng Nai – Sài Gòn.' },
        y1698: { tag: 'Bưu ảnh B', text: 'Nguyễn Hữu Cảnh kinh lược phương Nam, lập phủ Gia Định và dinh Phiên Trấn (1698).' },
        port: { tag: 'Bưu ảnh C', text: 'Sài Gòn – Chợ Lớn phát triển thành đô thị thương cảng sầm uất bậc nhất Nam Bộ.' },
        y1976: { tag: 'Bưu ảnh D', text: 'Quốc hội nước Việt Nam thống nhất quyết định đổi tên thành TP. Hồ Chí Minh (2/7/1976).' },
      },
      dragonHint: 'Gợi ý từ Rồng Hồng: Trước khi lập phủ hành chính năm 1698 đã có cư dân khai phá; sau 1698 đô thị thương cảng mới hình thành; cuối cùng là dấu mốc thống nhất 2/7/1976.',
    },
    quiz: [
      {
        q: 'Nhân vật nào được chúa Nguyễn cử vào kinh lược phương Nam năm 1698?',
        options: ['Nguyễn Tri Phương', 'Nguyễn Hữu Cảnh', 'Lý Công Uẩn', 'Nguyễn Công Trứ'],
        correct: 1,
        explain: 'Năm 1698, Lễ Thành hầu Nguyễn Hữu Cảnh vào kinh lược phương Nam, đặt nền móng tổ chức hành chính phủ Gia Định.',
        hint: 'Gợi ý Rồng Hồng: Tên ông được đặt cho một con đường lớn và cây cầu nổi tiếng tại TP. Hồ Chí Minh.',
      },
      {
        q: 'Cặp đơn vị hành chính nào được lập ra trong sự kiện năm 1698?',
        options: ['Thành Thăng Long và Đại La', 'Phủ Gia Định và dinh Phiên Trấn', 'Cửa biển Đà Nẵng và kinh đô Huế', 'Tỉnh Sài Gòn và Chợ Lớn'],
        correct: 1,
        explain: 'Hồ sơ Explore ghi rõ năm 1698 lập phủ Gia Định cùng huyện Tân Bình – dinh Phiên Trấn và huyện Phước Long – dinh Trấn Biên.',
        hint: 'Gợi ý Rồng Hồng: Gồm một “phủ” mang tên Gia Định và một “dinh” mang tên Phiên Trấn.',
      },
      {
        q: 'Ngày nào Quốc hội quyết định chính thức đặt tên Thành phố Hồ Chí Minh?',
        options: ['30/4/1975', '2/9/1945', '2/7/1976', '1/9/1858'],
        correct: 2,
        explain: 'Ngày 2/7/1976, tại kỳ họp đầu tiên của Quốc hội nước CHXHCN Việt Nam, Sài Gòn – Gia Định chính thức mang tên Thành phố Hồ Chí Minh.',
        hint: 'Gợi ý Rồng Hồng: Diễn ra vào tháng 7 năm 1976 — một năm sau ngày thống nhất đất nước.',
      },
    ],
    exploreUrl: VV.learnUrl('/explore', { provinces: ['TP Hồ Chí Minh'] }),
  },
];

export const CHAPTER_BY_ID = Object.fromEntries(CHAPTERS.map((c) => [c.id, c]));

const MVP_BY_PROVINCE = {
  VNHN: 'hanoi',
  ĐN_QN: 'danang',
  HCM_BRVT_BD: 'saigon',
};

// 36 Vietverse Atlas destinations (34 provinces/cities + Hoàng Sa + Trường Sa; Phú Quốc belongs to An Giang)
export const ATLAS_ENTRIES = Object.entries(provinceData)
  .filter(([id]) => id !== 'PQ')
  .map(([id, info]) => ({
    id,
    name: info.name,
    description: info.description && info.description !== 'Giữ nguyên' ? info.description : '',
    chapterId: MVP_BY_PROVINCE[id] || null,
    exploreUrl: VV.learnUrl('/explore', { provinces: [info.name] }),
  }));
