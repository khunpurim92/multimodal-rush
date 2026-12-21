// ข้อมูลเกมทั้งหมดอยู่ในไฟล์นี้ แก้ตัวเลขได้ที่นี่ที่เดียว

export const RULES = {
  transferCost: 400,      // บาท/ตัน ต่อจุดขนถ่าย
  transferDays: 1,        // วัน ต่อจุดขนถ่าย (เส้นทางเครื่องบินไม่เสียวัน)
  borderCost: 600,        // บาท/ตัน ต่อด่าน
  borderDays: 2,          // วัน ต่อด่าน
  latePct: { general: 0.10, heavy: 0.10, perishable: 0.15, highvalue: 0.25 }, // หักจากค่าจ้าง ต่อวันที่ช้า (สูงสุด 100%)
  spoilClaim: 0.5,        // ของสดเสียหาย: ไม่ได้ค่าจ้าง และจ่ายชดเชยอีก 50% ของค่าจ้าง
  holdingPerDay: 300,     // บาท/ตัน/วัน สำหรับงานที่เลื่อนไปสัปดาห์หน้า
  unshippedClaim: 0.5,    // งานที่ยังไม่ส่งเมื่อจบเกม: จ่ายชดเชย 50% ของค่าจ้าง
  weeks: 4,
  roundMinutes: [8, 8, 10, 10]
};

// weekday: 0 = จันทร์ ... 6 = อาทิตย์
// unit: truck = คิดต่อคัน, container = คิดต่อตู้, ton = คิดต่อตัน
export const MODES = {
  road:    { name: 'รถบรรทุก',       short: 'ถนน',   color: '#D4351F', ink: '#fff',    unit: 'truck',     unitTons: 20, rate: 50,  hiredRate: 75, fleet: 6, speed: 600, days: [0,1,2,3,4,5,6], daysText: 'ทุกวัน',        cap: null, note: 'คิดเต็มคันแม้ขนไม่เต็ม รถบริษัท 6 คัน/สัปดาห์ เกินนั้นต้องเช่า' },
  rail:    { name: 'รถไฟ',           short: 'ราง',   color: '#238A30', ink: '#fff',    unit: 'ton',       rate: 1.3,  speed: 400, days: [1,4],           daysText: 'อังคาร, ศุกร์', cap: 60,   note: 'คิดตามตันจริง วิ่งเฉพาะเส้นที่มีราง ต้องขนถ่ายหัวท้าย' },
  coastal: { name: 'เรือชายฝั่ง',    short: 'ชายฝั่ง', color: '#1A73C9', ink: '#fff',  unit: 'ton',       rate: 0.7,  speed: 350, days: [2],             daysText: 'พุธ',           cap: 80,   note: 'คิดตามตันจริง เฉพาะเมืองที่มีท่าเรือในประเทศ' },
  ocean:   { name: 'เรือข้ามประเทศ', short: 'ทะเล',  color: '#1D3F8F', ink: '#fff',    unit: 'container', unitTons: 20, rate: 9,   speed: 500, days: [3],             daysText: 'พฤหัสบดี',      cap: 8,    note: 'คิดเต็มตู้ 20 ตัน ตกรอบรอทั้งสัปดาห์' },
  air:     { name: 'เครื่องบิน',     short: 'บิน',   color: '#F7B500', ink: '#1C1F2A', unit: 'ton',       rate: 14,   speed: null, days: [0,1,2,3,4,5,6], daysText: 'ทุกวัน',      cap: 5,    note: 'ถึงใน 1 วัน ห้ามสินค้าหนัก เฉพาะเมืองที่มีสนามบิน' }
};
export const MODE_ORDER = ['road', 'rail', 'coastal', 'ocean', 'air'];
export const unitLabel = (m) => m.unit === 'truck' ? 'คัน' : m.unit === 'container' ? 'ตู้' : 'ตัน';

export const CARGO = {
  general:    'สินค้าทั่วไป',
  perishable: 'ของสด',
  heavy:      'เครื่องจักรหนัก (ห้ามขึ้นเครื่องบิน)',
  highvalue:  'สินค้ามูลค่าสูง'
};

// พิกัดบนแผนที่ (viewBox 0 0 600 570)
export const NODES = {
  BKK: { name: 'กรุงเทพฯ',   x: 170, y: 300 },
  LCB: { name: 'แหลมฉบัง',   x: 188, y: 318 },
  CM:  { name: 'เชียงใหม่',   x: 140, y: 190 },
  KK:  { name: 'ขอนแก่น',    x: 222, y: 252 },
  NK:  { name: 'หนองคาย',    x: 212, y: 216 },
  VTE: { name: 'เวียงจันทน์', x: 226, y: 198 },
  HY:  { name: 'หาดใหญ่',    x: 165, y: 470 },
  SK:  { name: 'สงขลา',      x: 186, y: 466 },
  SR:  { name: 'สุราษฎร์ธานี', x: 152, y: 418 },
  PK:  { name: 'ภูเก็ต',      x: 122, y: 455 },
  SG:  { name: 'สิงคโปร์',    x: 210, y: 546 },
  HAN: { name: 'ฮานอย',      x: 288, y: 138 },
  HP:  { name: 'ไฮฟอง',      x: 312, y: 154 },
  KM:  { name: 'คุนหมิง',     x: 250, y: 80 },
  SH:  { name: 'เซี่ยงไฮ้',   x: 520, y: 114 },
  QD:  { name: 'ชิงเต่า',     x: 586, y: 60 }
};

export const DESTS = {
  CM: 'เชียงใหม่', KK: 'ขอนแก่น', HY: 'หาดใหญ่', PK: 'ภูเก็ต', VTE: 'เวียงจันทน์',
  HAN: 'ฮานอย', SG: 'สิงคโปร์', KM: 'คุนหมิง', SH: 'เซี่ยงไฮ้', QD: 'ชิงเต่า'
};

// legs: [mode, km], transfers: จุดขนถ่าย, borders: ด่าน, path: เส้นบนแผนที่
export const ROUTES = {
  CM: [
    { id: 'CM-road', name: 'รถบรรทุก', legs: [['road', 700]], transfers: 0, borders: 0, path: [[170,300],[152,250],[140,190]] },
    { id: 'CM-rail', name: 'รถไฟ', legs: [['rail', 750]], transfers: 2, borders: 0, path: [[170,300],[162,248],[140,190]] },
    { id: 'CM-air',  name: 'เครื่องบิน', legs: [['air', 600]], transfers: 2, borders: 0, path: 'arc' }
  ],
  KK: [
    { id: 'KK-road', name: 'รถบรรทุก', legs: [['road', 450]], transfers: 0, borders: 0, path: [[170,300],[200,280],[222,252]] },
    { id: 'KK-rail', name: 'รถไฟ', legs: [['rail', 450]], transfers: 2, borders: 0, path: [[170,300],[190,270],[222,252]] }
  ],
  HY: [
    { id: 'HY-road',    name: 'รถบรรทุก', legs: [['road', 950]], transfers: 0, borders: 0, path: [[170,300],[166,370],[150,420],[165,470]] },
    { id: 'HY-rail',    name: 'รถไฟ', legs: [['rail', 950]], transfers: 2, borders: 0, path: [[170,300],[176,370],[160,420],[165,470]] },
    { id: 'HY-coastal', name: 'เรือชายฝั่งผ่านสงขลา', legs: [['coastal', 900]], transfers: 2, borders: 0, path: [[188,318],[208,362],[204,420],[194,466],[165,470]] },
    { id: 'HY-air',     name: 'เครื่องบิน', legs: [['air', 800]], transfers: 2, borders: 0, path: 'arc' }
  ],
  PK: [
    { id: 'PK-road', name: 'รถบรรทุก', legs: [['road', 850]], transfers: 0, borders: 0, path: [[170,300],[160,370],[146,420],[122,455]] },
    { id: 'PK-rail', name: 'รถไฟถึงสุราษฎร์ฯ แล้วต่อรถบรรทุก', legs: [['rail', 650], ['road', 290]], transfers: 2, borders: 0, path: [[170,300],[174,370],[152,418],[122,455]] },
    { id: 'PK-air',  name: 'เครื่องบิน', legs: [['air', 700]], transfers: 2, borders: 0, path: 'arc' }
  ],
  VTE: [
    { id: 'VTE-road', name: 'รถบรรทุกข้ามสะพานมิตรภาพ', legs: [['road', 640]], transfers: 0, borders: 1, path: [[170,300],[198,262],[212,216],[226,198]] },
    { id: 'VTE-rail', name: 'รถไฟผ่านหนองคาย', legs: [['rail', 640]], transfers: 2, borders: 1, path: [[170,300],[210,262],[212,216],[226,198]] }
  ],
  HAN: [
    { id: 'HAN-road', name: 'รถบรรทุกผ่านลาว', legs: [['road', 1500]], transfers: 0, borders: 2, path: [[170,300],[212,216],[250,180],[288,138]] },
    { id: 'HAN-sea',  name: 'เรือไปไฮฟอง แล้วต่อรถบรรทุก', legs: [['ocean', 2700], ['road', 120]], transfers: 2, borders: 1, path: [[188,318],[218,348],[272,380],[332,348],[366,262],[346,178],[312,154],[288,138]] }
  ],
  SG: [
    { id: 'SG-road', name: 'รถบรรทุกผ่านมาเลเซีย', legs: [['road', 1900]], transfers: 0, borders: 2, path: [[170,300],[166,370],[150,420],[165,470],[186,512],[210,546]] },
    { id: 'SG-rail', name: 'รถไฟผ่านปาดังเบซาร์', legs: [['rail', 1950]], transfers: 2, borders: 2, path: [[170,300],[176,370],[160,420],[175,470],[196,512],[210,546]] },
    { id: 'SG-sea',  name: 'เรือจากแหลมฉบัง', legs: [['ocean', 1500]], transfers: 2, borders: 1, path: [[188,318],[218,362],[232,440],[234,520],[210,546]] },
    { id: 'SG-air',  name: 'เครื่องบิน', legs: [['air', 1400]], transfers: 2, borders: 1, path: 'arc' }
  ],
  KM: [
    { id: 'KM-road', name: 'รถบรรทุกเส้นทาง R3A', legs: [['road', 1800]], transfers: 0, borders: 2, path: [[170,300],[140,190],[196,128],[250,80]] },
    { id: 'KM-rail', name: 'รถไฟไทย–ลาว–จีน', legs: [['rail', 1680]], transfers: 3, borders: 2, path: [[170,300],[212,216],[226,198],[250,80]] },
    { id: 'KM-air',  name: 'เครื่องบิน', legs: [['air', 1600]], transfers: 2, borders: 1, path: 'arc' }
  ],
  SH: [
    { id: 'SH-sea',  name: 'เรือตรงจากแหลมฉบัง', legs: [['ocean', 4100]], transfers: 2, borders: 1, path: [[188,318],[218,348],[278,384],[386,334],[424,232],[472,178],[520,114]] },
    { id: 'SH-road', name: 'รถบรรทุกผ่านลาว–จีน', legs: [['road', 3800]], transfers: 0, borders: 2, path: [[170,300],[140,190],[196,128],[250,80],[340,128],[430,132],[520,114]] },
    { id: 'SH-rail', name: 'รถไฟไทย–ลาว–จีน', legs: [['rail', 3700]], transfers: 3, borders: 2, path: [[170,300],[212,216],[226,198],[250,80],[340,100],[440,112],[520,114]] },
    { id: 'SH-air',  name: 'เครื่องบินจากสุวรรณภูมิ', legs: [['air', 2900]], transfers: 2, borders: 1, path: 'arc' }
  ],
  QD: [
    { id: 'QD-sea',     name: 'เรือตรงจากแหลมฉบัง', legs: [['ocean', 5000]], transfers: 2, borders: 1, path: [[188,318],[218,348],[278,384],[400,340],[452,232],[540,150],[596,98],[586,60]] },
    { id: 'QD-searail', name: 'เรือถึงเซี่ยงไฮ้ แล้วต่อรถไฟจีน', legs: [['ocean', 4100], ['rail', 700]], transfers: 3, borders: 1, path: [[188,318],[218,348],[278,384],[386,334],[424,232],[472,178],[520,114],[560,84],[586,60]] },
    { id: 'QD-rail',    name: 'รถไฟไทย–ลาว–จีน', legs: [['rail', 4300]], transfers: 3, borders: 2, path: [[170,300],[212,216],[226,198],[250,80],[380,66],[520,52],[586,60]] },
    { id: 'QD-air',     name: 'เครื่องบิน', legs: [['air', 3300]], transfers: 2, borders: 1, path: 'arc' }
  ]
};

// tons: ตัน, due: ต้องถึงภายในวันที่ (นับวันต่อเนื่องทั้งเกม), revPerTon: ค่าจ้างที่ลูกค้าจ่ายต่อตัน, maxDays: เวลาเดินทางสูงสุดของของสด
export const ORDERS = [
  { id: 'A1', week: 1, dest: 'CM',  tons: 40,  cargo: 'general',    due: 5,  revPerTon: 2300 },
  { id: 'A2', week: 1, dest: 'KK',  tons: 60,  cargo: 'general',    due: 6,  revPerTon: 1700 },
  { id: 'A3', week: 1, dest: 'PK',  tons: 8,   cargo: 'perishable', due: 4,  revPerTon: 7000, maxDays: 3 },
  { id: 'A4', week: 1, dest: 'HY',  tons: 50,  cargo: 'general',    due: 5,  revPerTon: 4000 },
  { id: 'A5', week: 1, dest: 'VTE', tons: 30,  cargo: 'general',    due: 7,  revPerTon: 3200 },
  { id: 'B1', week: 2, dest: 'HAN', tons: 50,  cargo: 'general',    due: 18, revPerTon: 7500 },
  { id: 'B2', week: 2, dest: 'SG',  tons: 100, cargo: 'general',    due: 17, revPerTon: 4000 },
  { id: 'B3', week: 2, dest: 'CM',  tons: 3,   cargo: 'highvalue',  due: 9,  revPerTon: 20000 },
  { id: 'B4', week: 2, dest: 'KK',  tons: 25,  cargo: 'perishable', due: 10, revPerTon: 3500, maxDays: 2 },
  { id: 'B5', week: 2, dest: 'HY',  tons: 40,  cargo: 'general',    due: 13, revPerTon: 3500 },
  { id: 'C1', week: 3, dest: 'SH',  tons: 120, cargo: 'general',    due: 31, revPerTon: 4200 },
  { id: 'C2', week: 3, dest: 'KM',  tons: 40,  cargo: 'perishable', due: 22, revPerTon: 7500, maxDays: 8 },
  { id: 'C3', week: 3, dest: 'QD',  tons: 60,  cargo: 'heavy',      due: 33, revPerTon: 5500 },
  { id: 'C4', week: 3, dest: 'PK',  tons: 15,  cargo: 'general',    due: 19, revPerTon: 4000 },
  { id: 'C5', week: 3, dest: 'SH',  tons: 2,   cargo: 'highvalue',  due: 21, revPerTon: 60000, rush: true },
  { id: 'D1', week: 4, dest: 'QD',  tons: 100, cargo: 'general',    due: 40, revPerTon: 4500 },
  { id: 'D2', week: 4, dest: 'SH',  tons: 30,  cargo: 'perishable', due: 40, revPerTon: 15000, maxDays: 16 },
  { id: 'D3', week: 4, dest: 'HAN', tons: 20,  cargo: 'general',    due: 32, revPerTon: 6000 },
  { id: 'D4', week: 4, dest: 'SG',  tons: 50,  cargo: 'general',    due: 33, revPerTon: 4500 },
  { id: 'D5', week: 4, dest: 'KM',  tons: 5,   cargo: 'highvalue',  due: 28, revPerTon: 40000, rush: true }
];

// การ์ดเหตุการณ์
// known: รู้ตั้งแต่เริ่มสัปดาห์ (เปลี่ยนตัวเลขให้ต้องคำนวณใหม่)
// risk: เห็นแค่พยากรณ์และโอกาสเกิด ผลจริงเปิดตอนจบสัปดาห์ (ทุกทีมในห้องได้ผลเดียวกัน)
const southRoad = (route) => ['HY', 'PK', 'SG'].includes(route.id.split('-')[0]) && route.legs.some(l => l[0] === 'road');
export const EVENTS = {
  2: { known: { title: 'ราคาน้ำมันขึ้น', text: 'ค่ารถบรรทุกทั้งรถบริษัทและรถเช่าแพงขึ้น 20% ในสัปดาห์นี้', roadMult: 1.2 } },
  3: { risk:  { title: 'พยากรณ์: พายุเข้าภาคใต้', text: 'โอกาส 50% ที่รถบรรทุกไปหาดใหญ่ ภูเก็ต และสิงคโปร์ จะใช้เวลาเพิ่ม 3 วัน ผลจริงรู้ตอนจบสัปดาห์', prob: 0.5, delay: 3, applies: southRoad } },
  4: { known: { title: 'รถไฟเหมาขบวน', text: 'ถ้าทีมส่งทางรถไฟรวมครบ 60 ตันในสัปดาห์นี้ ค่ารถไฟทุกตันลด 25%', railBulk: { minTons: 60, mult: 0.75 } },
       risk:  { title: 'พยากรณ์: ท่าเรือเซี่ยงไฮ้แออัด', text: 'โอกาส 40% ที่เรือไปหรือผ่านเซี่ยงไฮ้จะใช้เวลาเพิ่ม 4 วัน ผลจริงรู้ตอนจบสัปดาห์', prob: 0.4, delay: 4, applies: (route) => route.id === 'SH-sea' || route.id === 'QD-searail' } }
};

export const DAY_NAMES = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
