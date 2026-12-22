// ข้อมูลเกมทั้งหมดอยู่ในไฟล์นี้ แก้ตัวเลขได้ที่นี่ที่เดียว

export const RULES = {
  transferCost: 400,      // บาท/ตัน ต่อจุดขนถ่าย
  transferDays: 1,        // วัน ต่อจุดขนถ่าย (เส้นทางเครื่องบินไม่เสียวัน)
  drayCost: 1500,         // บาท/คัน ต่อขา รถหัวท้ายรับส่งระหว่างลูกค้ากับสถานี ท่าเรือ หรือสนามบิน (ไม่นับโควตารถบริษัท)
  borderCost: 600,        // บาท/ตัน ต่อด่าน
  borderDays: 2,          // วัน ต่อด่าน
  latePct: { general: 0.08, heavy: 0.08, perishable: 0.12, highvalue: 0.20 }, // หักจากค่าจ้าง ต่อวันที่ช้า (สูงสุด 100%)
  spoilClaim: 0.5,        // ของสดเสียหาย: ไม่ได้ค่าจ้าง และจ่ายชดเชยอีก 50% ของค่าจ้าง
  holdingPerDay: 300,     // บาท/ตัน/วัน สำหรับงานที่เลื่อนไปสัปดาห์หน้า
  unshippedClaim: 0.5,    // งานที่ยังไม่ส่งเมื่อจบเกม: จ่ายชดเชย 50% ของค่าจ้าง
  weeks: 4,
  roundMinutes: [8, 8, 10, 10]
};

// weekday: 0 = จันทร์ ... 6 = อาทิตย์
// unit: truck = คิดต่อคัน, container = คิดต่อตู้, ton = คิดต่อตัน
export const MODES = {
  road:    { name: 'รถบรรทุก',       short: 'ถนน',   color: '#D4351F', ink: '#fff',    unit: 'truck',     unitTons: 20, rate: 50,  hiredRate: 75, fleet: 8, speed: 600, days: [0,1,2,3,4,5,6], daysText: 'ทุกวัน',        cap: null, note: 'คิดเต็มคันแม้ขนไม่เต็ม รถบริษัท 8 คัน/สัปดาห์ เกินนั้นต้องเช่า' },
  rail:    { name: 'รถไฟ',           short: 'ราง',   color: '#238A30', ink: '#fff',    unit: 'ton',       rate: 1.3,  speed: 400, days: [1,4],           daysText: 'อังคาร, ศุกร์', cap: null, lines: true, note: 'คิดตามตันจริง ที่ว่างแยกตามสาย ต้องขนถ่ายหัวท้าย' },
  coastal: { name: 'เรือชายฝั่ง',    short: 'ชายฝั่ง', color: '#1A73C9', ink: '#fff',  unit: 'ton',       rate: 0.7,  speed: 350, days: [2],             daysText: 'พุธ',           cap: 80,   note: 'คิดตามตันจริง เฉพาะเมืองที่มีท่าเรือในประเทศ' },
  ocean:   { name: 'เรือข้ามประเทศ', short: 'ทะเล',  color: '#1D3F8F', ink: '#fff',    unit: 'container', unitTons: 20, rate: 9,   speed: 500, days: [3],             daysText: 'พฤหัสบดี',      cap: null, lines: true, note: 'คิดเต็มตู้ 20 ตัน ที่ว่างแยกตามสายเรือ ตกรอบรอทั้งสัปดาห์' },
  air:     { name: 'เครื่องบิน',     short: 'บิน',   color: '#F7B500', ink: '#1C1F2A', unit: 'ton',       rate: 14,   speed: null, days: [0,1,2,3,4,5,6], daysText: 'ทุกวัน',      cap: 5,    note: 'ถึงใน 1 วัน ห้ามสินค้าหนัก เฉพาะเมืองที่มีสนามบิน' }
};
// ที่ว่างต่อสัปดาห์แยกตามสาย (รถไฟเป็นตัน เรือข้ามประเทศเป็นตู้)
export const LINES = {
  'rail:north': { name: 'รถไฟสายเหนือ', cap: 40, mode: 'rail' },
  'rail:ne':    { name: 'รถไฟสายอีสาน', cap: 60, mode: 'rail' },
  'rail:south': { name: 'รถไฟสายใต้', cap: 60, mode: 'rail' },
  'rail:lcr':   { name: 'รถไฟลาว–จีน จากเวียงจันทน์', cap: 60, mode: 'rail', days: [0,1,2,3,4,5,6], daysText: 'ทุกวัน' },
  'ocean:china': { name: 'เรือสายจีน', cap: 8, mode: 'ocean' },
  'ocean:asean': { name: 'เรือสายอาเซียน', cap: 6, mode: 'ocean' }
};

export const MODE_ORDER = ['road', 'rail', 'coastal', 'ocean', 'air'];
export const unitLabel = (m) => m.unit === 'truck' ? 'คัน' : m.unit === 'container' ? 'ตู้' : 'ตัน';

export const CARGO = {
  general:    'สินค้าทั่วไป',
  perishable: 'ของสด',
  heavy:      'เครื่องจักรหนัก (ห้ามขึ้นเครื่องบิน)',
  highvalue:  'สินค้ามูลค่าสูง'
};

// พิกัดจริง [ละติจูด, ลองจิจูด] ของเมืองและจุดผ่านบนแผนที่
export const NODES = {
  BKK: { name: 'กรุงเทพฯ', ll: [13.75, 100.50] }, LCB: { name: 'แหลมฉบัง', ll: [13.08, 100.88] },
  CM: { name: 'เชียงใหม่', ll: [18.79, 98.98] }, KK: { name: 'ขอนแก่น', ll: [16.43, 102.83] },
  NK: { name: 'หนองคาย', ll: [17.88, 102.74] }, VTE: { name: 'เวียงจันทน์', ll: [17.97, 102.63] },
  HY: { name: 'หาดใหญ่', ll: [7.01, 100.47] }, SK: { name: 'สงขลา', ll: [7.20, 100.59] },
  SR: { name: 'สุราษฎร์ธานี', ll: [9.14, 99.33] }, PK: { name: 'ภูเก็ต', ll: [7.88, 98.39] },
  SG: { name: 'สิงคโปร์', ll: [1.29, 103.85] }, HAN: { name: 'ฮานอย', ll: [21.03, 105.85] },
  HP: { name: 'ไฮฟอง', ll: [20.86, 106.68] }, KM: { name: 'คุนหมิง', ll: [25.04, 102.71] },
  SH: { name: 'เซี่ยงไฮ้', ll: [31.23, 121.47] }, QD: { name: 'ชิงเต่า', ll: [36.07, 120.38] },
  PB: { name: 'ปาดังเบซาร์', ll: [6.66, 100.32] }, BT: { name: 'บ่อเต็น', ll: [21.18, 101.68] },
  KL: { name: 'กัวลาลัมเปอร์', ll: [3.14, 101.69] }, CR: { name: 'เชียงราย', ll: [19.91, 99.84] },
  KR: { name: 'นครราชสีมา', ll: [14.97, 102.10] }, CS: { name: 'ฉางซา', ll: [28.23, 112.94] },
  LPB: { name: 'หลวงพระบาง', ll: [19.88, 102.13] }
};
// จุดผ่าน (ไม่แสดงชื่อ)
export const WAY = {
  // ถนน
  TAK: [16.88, 99.13], SRB: [14.53, 100.91], UD: [17.41, 102.79], PBI: [13.11, 99.94], RN: [9.96, 98.64], TKP: [8.87, 98.35], SDO: [6.64, 100.42],
  // ทางรถไฟ
  AYT: [14.35, 100.57], LBR: [14.80, 100.65], PSL: [16.82, 100.26], UTD: [17.62, 100.10], DCH: [17.98, 100.05], KKO: [14.59, 101.00], BYI: [15.59, 102.43],
  NPT: [13.82, 100.06], RBR: [13.54, 99.81], TSO: [8.16, 99.68], AST: [6.12, 100.37],
  NSW: [15.70, 100.12], LPG: [18.29, 99.49], CK: [20.26, 100.41], LNT: [20.95, 101.40], JH: [22.01, 100.80], PU: [22.78, 100.97],
  VV: [18.92, 102.45], HH: [12.57, 99.95], CP: [10.50, 99.18], NST: [8.43, 99.96], PL: [7.62, 100.07], BW: [5.40, 100.37], JB: [1.49, 103.74],
  PNG: [8.45, 98.53], VINH: [18.67, 105.68], LS: [18.39, 105.17], GY: [26.65, 106.63], WH: [30.59, 114.31], NC: [28.68, 115.86],
  HZ: [30.27, 120.15], ZZ: [34.75, 113.62], JN: [36.65, 117.12], YZ: [32.39, 119.41], LYG: [34.60, 119.22],
  G1: [11.5, 101.2], G2: [9.0, 102.6], G3: [8.2, 104.9], V1: [10.0, 109.6], V2: [15.5, 110.0], V3: [19.3, 107.6],
  S1: [12.5, 110.8], S2: [18.0, 113.0], S3: [22.0, 116.8], S4: [24.8, 119.9], S5: [28.5, 122.6], S6: [30.9, 122.3],
  Q1: [32.0, 123.0], Q2: [35.0, 121.5], M1: [6.0, 103.7], M2: [3.0, 104.6], M3: [1.35, 104.3], C1: [11.0, 100.6], C2: [8.8, 100.6], C3: [7.5, 100.8]
};

export const DESTS = {
  CM: 'เชียงใหม่', KK: 'ขอนแก่น', HY: 'หาดใหญ่', PK: 'ภูเก็ต', VTE: 'เวียงจันทน์',
  HAN: 'ฮานอย', SG: 'สิงคโปร์', KM: 'คุนหมิง', SH: 'เซี่ยงไฮ้', QD: 'ชิงเต่า'
};

// hubs: จุดเปลี่ยนโหมดหรือเปลี่ยนขบวนตามลำดับ (จำนวนเท่ากับ transfers) ว่าง = รถบรรทุกคันเดียวตลอดทาง
// legs: [mode, km], transfers: จุดขนถ่าย, borders: ด่าน, path: เส้นบนแผนที่
export const ROUTES = {
  CM: [
    { id: 'CM-road', name: 'รถบรรทุก', legs: [['road', 690]], transfers: 0, hubs: [], borders: 0, path: [['BKK', 'NSW', 'TAK', 'LPG', 'CM']] },
    { id: 'CM-rail', name: 'รถไฟ', legs: [['rail', 750, 'north']], transfers: 2, hubs: ['ลาดกระบัง', 'สถานีเชียงใหม่'], borders: 0, path: [['BKK', 'AYT', 'LBR', 'PSL', 'UTD', 'DCH', 'LPG', 'CM']] },
    { id: 'CM-air',  name: 'เครื่องบิน', legs: [['air', 600]], transfers: 2, hubs: ['สุวรรณภูมิ', 'สนามบินเชียงใหม่'], borders: 0, path: 'air' }
  ],
  KK: [
    { id: 'KK-road', name: 'รถบรรทุก', legs: [['road', 445]], transfers: 0, hubs: [], borders: 0, path: [['BKK', 'SRB', 'KR', 'KK']] },
    { id: 'KK-rail', name: 'รถไฟ', legs: [['rail', 450, 'ne']], transfers: 2, hubs: ['ลาดกระบัง', 'สถานีขอนแก่น'], borders: 0, path: [['BKK', 'AYT', 'KKO', 'KR', 'BYI', 'KK']] }
  ],
  HY: [
    { id: 'HY-road',    name: 'รถบรรทุก', legs: [['road', 930]], transfers: 0, hubs: [], borders: 0, path: [['BKK', 'PBI', 'HH', 'CP', 'SR', 'TSO', 'PL', 'HY']] },
    { id: 'HY-rail',    name: 'รถไฟ', legs: [['rail', 945, 'south']], transfers: 2, hubs: ['ลาดกระบัง', 'ชุมทางหาดใหญ่'], borders: 0, path: [['BKK', 'NPT', 'RBR', 'PBI', 'HH', 'CP', 'SR', 'TSO', 'PL', 'HY']] },
    { id: 'HY-coastal', name: 'เรือชายฝั่งผ่านสงขลา', legs: [['coastal', 900]], transfers: 2, hubs: ['แหลมฉบัง', 'ท่าเรือสงขลา'], borders: 0, path: [['LCB', 'G1', 'C1', 'C2', 'C3', 'SK']] },
    { id: 'HY-air',     name: 'เครื่องบิน', legs: [['air', 800]], transfers: 2, hubs: ['สุวรรณภูมิ', 'สนามบินหาดใหญ่'], borders: 0, path: 'air' }
  ],
  PK: [
    { id: 'PK-road', name: 'รถบรรทุก', legs: [['road', 860]], transfers: 0, hubs: [], borders: 0, path: [['BKK', 'PBI', 'HH', 'CP', 'RN', 'TKP', 'PNG', 'PK']] },
    { id: 'PK-rail', name: 'รถไฟถึงสุราษฎร์ฯ แล้วต่อรถบรรทุก', legs: [['rail', 650, 'south'], ['road', 290]], transfers: 2, hubs: ['ลาดกระบัง', 'สุราษฎร์ธานี'], borders: 0, path: [['BKK', 'NPT', 'RBR', 'PBI', 'HH', 'CP', 'SR'], ['SR', 'PNG', 'PK']] },
    { id: 'PK-air',  name: 'เครื่องบิน', legs: [['air', 700]], transfers: 2, hubs: ['สุวรรณภูมิ', 'สนามบินภูเก็ต'], borders: 0, path: 'air' }
  ],
  VTE: [
    { id: 'VTE-road', name: 'รถบรรทุกข้ามสะพานมิตรภาพ', legs: [['road', 640]], transfers: 0, hubs: [], borders: 1, path: [['BKK', 'SRB', 'KR', 'KK', 'UD', 'NK', 'VTE']] },
    { id: 'VTE-rail', name: 'รถไฟผ่านหนองคาย', legs: [['rail', 630, 'ne']], transfers: 2, hubs: ['ลาดกระบัง', 'สถานีเวียงจันทน์'], borders: 1, path: [['BKK', 'AYT', 'KKO', 'KR', 'BYI', 'KK', 'UD', 'NK', 'VTE']] }
  ],
  HAN: [
    { id: 'HAN-road', name: 'รถบรรทุกผ่านลาว', legs: [['road', 1500]], transfers: 0, hubs: [], borders: 2, path: [['BKK', 'SRB', 'KR', 'KK', 'UD', 'NK', 'VTE', 'LS', 'VINH', 'HAN']] },
    { id: 'HAN-sea',  name: 'เรือไปไฮฟอง แล้วต่อรถบรรทุก', legs: [['ocean', 2700, 'asean'], ['road', 120]], transfers: 2, hubs: ['แหลมฉบัง', 'ท่าเรือไฮฟอง'], borders: 1, path: [['LCB', 'G1', 'G2', 'G3', 'V1', 'V2', 'V3', 'HP'], ['HP', 'HAN']] }
  ],
  SG: [
    { id: 'SG-road', name: 'รถบรรทุกผ่านมาเลเซีย', legs: [['road', 1880]], transfers: 0, hubs: [], borders: 2, path: [['BKK', 'PBI', 'HH', 'CP', 'SR', 'TSO', 'PL', 'HY', 'SDO', 'AST', 'BW', 'KL', 'JB', 'SG']] },
    { id: 'SG-rail', name: 'รถไฟผ่านปาดังเบซาร์', legs: [['rail', 1950, 'south']], transfers: 2, hubs: ['ลาดกระบัง', 'สถานีสิงคโปร์'], borders: 2, path: [['BKK', 'NPT', 'RBR', 'PBI', 'HH', 'CP', 'SR', 'TSO', 'PL', 'HY', 'PB', 'AST', 'BW', 'KL', 'JB', 'SG']] },
    { id: 'SG-sea',  name: 'เรือจากแหลมฉบัง', legs: [['ocean', 1500, 'asean']], transfers: 2, hubs: ['แหลมฉบัง', 'ท่าเรือสิงคโปร์'], borders: 1, path: [['LCB', 'G1', 'G2', 'M1', 'M2', 'M3', 'SG']] },
    { id: 'SG-air',  name: 'เครื่องบิน', legs: [['air', 1400]], transfers: 2, hubs: ['สุวรรณภูมิ', 'สนามบินสิงคโปร์'], borders: 1, path: 'air' }
  ],
  KM: [
    { id: 'KM-road', name: 'รถบรรทุกเส้นทาง R3A', legs: [['road', 1880]], transfers: 0, hubs: [], borders: 2, path: [['BKK', 'NSW', 'TAK', 'LPG', 'CR', 'CK', 'LNT', 'BT', 'JH', 'PU', 'KM']] },
    { id: 'KM-rail', name: 'รถไฟไทย–ลาว–จีน', legs: [['rail', 1680, 'ne']], transfers: 3, hubs: ['ลาดกระบัง', 'เวียงจันทน์ (เปลี่ยนขบวน)', 'สถานีคุนหมิง'], borders: 2, path: [['BKK', 'AYT', 'KKO', 'KR', 'BYI', 'KK', 'UD', 'NK', 'VTE', 'VV', 'LPB', 'BT', 'JH', 'PU', 'KM']] },
    { id: 'KM-mix', name: 'รถบรรทุก + รถไฟลาว–จีน', legs: [['road', 640], ['rail', 1035, 'lcr']], transfers: 2, hubs: ['เวียงจันทน์', 'สถานีคุนหมิง'], borders: 2, path: [['BKK', 'SRB', 'KR', 'KK', 'UD', 'NK', 'VTE'], ['VTE', 'VV', 'LPB', 'BT', 'JH', 'PU', 'KM']] },
    { id: 'KM-air',  name: 'เครื่องบิน', legs: [['air', 1600]], transfers: 2, hubs: ['สุวรรณภูมิ', 'สนามบินคุนหมิง'], borders: 1, path: 'air' }
  ],
  SH: [
    { id: 'SH-sea',  name: 'เรือตรงจากแหลมฉบัง', legs: [['ocean', 4100, 'china']], transfers: 2, hubs: ['แหลมฉบัง', 'ท่าเรือเซี่ยงไฮ้'], borders: 1, path: [['LCB', 'G1', 'G2', 'G3', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'SH']] },
    { id: 'SH-road', name: 'รถบรรทุกผ่านลาว–จีน', legs: [['road', 3880]], transfers: 0, hubs: [], borders: 2, path: [['BKK', 'NSW', 'TAK', 'LPG', 'CR', 'CK', 'LNT', 'BT', 'JH', 'PU', 'KM', 'GY', 'CS', 'NC', 'HZ', 'SH']] },
    { id: 'SH-rail', name: 'รถไฟไทย–ลาว–จีน', legs: [['rail', 3700, 'ne']], transfers: 3, hubs: ['ลาดกระบัง', 'เวียงจันทน์ (เปลี่ยนขบวน)', 'สถานีเซี่ยงไฮ้'], borders: 2, path: [['BKK', 'AYT', 'KKO', 'KR', 'BYI', 'KK', 'UD', 'NK', 'VTE', 'VV', 'LPB', 'BT', 'JH', 'PU', 'KM', 'GY', 'CS', 'NC', 'HZ', 'SH']] },
    { id: 'SH-mix', name: 'รถบรรทุก + รถไฟลาว–จีน', legs: [['road', 640], ['rail', 3335, 'lcr']], transfers: 2, hubs: ['เวียงจันทน์', 'สถานีเซี่ยงไฮ้'], borders: 2, path: [['BKK', 'SRB', 'KR', 'KK', 'UD', 'NK', 'VTE'], ['VTE', 'VV', 'LPB', 'BT', 'JH', 'PU', 'KM', 'GY', 'CS', 'NC', 'HZ', 'SH']] },
    { id: 'SH-air',  name: 'เครื่องบินจากสุวรรณภูมิ', legs: [['air', 2900]], transfers: 2, hubs: ['สุวรรณภูมิ', 'สนามบินเซี่ยงไฮ้'], borders: 1, path: 'air' }
  ],
  QD: [
    { id: 'QD-sea',     name: 'เรือจากแหลมฉบัง แวะหลายท่า', legs: [['ocean', 6500, 'china']], transfers: 2, hubs: ['แหลมฉบัง', 'ท่าเรือชิงเต่า'], borders: 1, path: [['LCB', 'G1', 'G2', 'G3', 'S1', 'S2', 'S3', 'S4', 'S5', 'Q1', 'Q2', 'QD']] },
    { id: 'QD-searail', name: 'เรือถึงเซี่ยงไฮ้ แล้วต่อรถไฟจีน', legs: [['ocean', 4100, 'china'], ['rail', 700, 'cn']], transfers: 3, hubs: ['แหลมฉบัง', 'ท่าเรือเซี่ยงไฮ้', 'สถานีชิงเต่า'], borders: 1, path: [['LCB', 'G1', 'G2', 'G3', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'SH'], ['SH', 'YZ', 'LYG', 'QD']] },
    { id: 'QD-rail',    name: 'รถไฟไทย–ลาว–จีน', legs: [['rail', 4300, 'ne']], transfers: 3, hubs: ['ลาดกระบัง', 'เวียงจันทน์ (เปลี่ยนขบวน)', 'สถานีชิงเต่า'], borders: 2, path: [['BKK', 'AYT', 'KKO', 'KR', 'BYI', 'KK', 'UD', 'NK', 'VTE', 'VV', 'LPB', 'BT', 'JH', 'PU', 'KM', 'GY', 'CS', 'WH', 'ZZ', 'JN', 'QD']] },
    { id: 'QD-air',     name: 'เครื่องบิน', legs: [['air', 3300]], transfers: 2, hubs: ['สุวรรณภูมิ', 'สนามบินชิงเต่า'], borders: 1, path: 'air' }
  ]
};

// tons: ตัน, due: ต้องถึงภายในวันที่ (นับวันต่อเนื่องทั้งเกม), revPerTon: ค่าจ้างที่ลูกค้าจ่ายต่อตัน, maxDays: เวลาเดินทางสูงสุดของของสด
export const BASE_ORDERS = [
  { id: 'A1', week: 1, dest: 'CM',  tons: 40,  cargo: 'general',    due: 5,  revPerTon: 2600 },
  { id: 'A2', week: 1, dest: 'KK',  tons: 60,  cargo: 'general',    due: 6,  revPerTon: 2000 },
  { id: 'A3', week: 1, dest: 'PK',  tons: 8,   cargo: 'perishable', due: 4,  revPerTon: 8000, maxDays: 3 },
  { id: 'A4', week: 1, dest: 'HY',  tons: 50,  cargo: 'general',    due: 6,  revPerTon: 4600 },
  { id: 'A5', week: 1, dest: 'VTE', tons: 30,  cargo: 'general',    due: 7,  revPerTon: 3700 },
  { id: 'B1', week: 2, dest: 'HAN', tons: 50,  cargo: 'general',    due: 19, revPerTon: 8600 },
  { id: 'B2', week: 2, dest: 'SG',  tons: 100, cargo: 'general',    due: 17, revPerTon: 4600 },
  { id: 'B3', week: 2, dest: 'CM',  tons: 3,   cargo: 'highvalue',  due: 9,  revPerTon: 23000 },
  { id: 'B4', week: 2, dest: 'KK',  tons: 25,  cargo: 'perishable', due: 10, revPerTon: 4000, maxDays: 2 },
  { id: 'B5', week: 2, dest: 'HY',  tons: 40,  cargo: 'general',    due: 14, revPerTon: 4000 },
  { id: 'C1', week: 3, dest: 'SH',  tons: 120, cargo: 'general',    due: 31, revPerTon: 4800 },
  { id: 'C2', week: 3, dest: 'KM',  tons: 40,  cargo: 'perishable', due: 25, revPerTon: 8600, maxDays: 10 },
  { id: 'C3', week: 3, dest: 'QD',  tons: 60,  cargo: 'heavy',      due: 33, revPerTon: 6300 },
  { id: 'C4', week: 3, dest: 'PK',  tons: 15,  cargo: 'general',    due: 21, revPerTon: 4600 },
  { id: 'C5', week: 3, dest: 'SH',  tons: 2,   cargo: 'highvalue',  due: 21, revPerTon: 69000, rush: true },
  { id: 'C6', week: 3, dest: 'HY',  tons: 20,  cargo: 'general',    due: 21, revPerTon: 6000,  rush: true },
  { id: 'D1', week: 4, dest: 'QD',  tons: 100, cargo: 'general',    due: 40, revPerTon: 5200 },
  { id: 'D2', week: 4, dest: 'SH',  tons: 30,  cargo: 'perishable', due: 39, revPerTon: 17200, maxDays: 16 },
  { id: 'D3', week: 4, dest: 'HAN', tons: 20,  cargo: 'general',    due: 33, revPerTon: 6900 },
  { id: 'D4', week: 4, dest: 'SG',  tons: 50,  cargo: 'general',    due: 33, revPerTon: 5200 },
  { id: 'D5', week: 4, dest: 'KM',  tons: 5,   cargo: 'highvalue',  due: 28, revPerTon: 46000, rush: true },
  { id: 'D6', week: 4, dest: 'SG',  tons: 10,  cargo: 'highvalue',  due: 32, revPerTon: 15000, rush: true }
];
// โจทย์ที่ใช้อยู่: ปกติคือโจทย์หลัก ห้องที่เล่นรอบซ้อมใช้โจทย์สุ่มที่เก็บในห้อง
export const ORDERS = [...BASE_ORDERS];
const BASE_WEEKS = RULES.weeks;
let setKey = '';
export function useSet(set) {
  const key = set ? JSON.stringify(set) : ''; if (key === setKey) return;
  setKey = key; RULES.weeks = set ? set.weeks : BASE_WEEKS;
  ORDERS.splice(0, ORDERS.length, ...(set ? set.orders : BASE_ORDERS));
}


// การ์ดเหตุการณ์
// known: รู้ตั้งแต่เริ่มสัปดาห์ (เปลี่ยนตัวเลขให้ต้องคำนวณใหม่)
// risk: เห็นแค่พยากรณ์และโอกาสเกิด ผลจริงเปิดตอนจบสัปดาห์ (ทุกทีมในห้องได้ผลเดียวกัน)
const southRoad = (route) => ['HY', 'PK', 'SG'].includes(route.id.split('-')[0]) && route.legs.some(l => l[0] === 'road');
// การ์ดรู้ล่วงหน้า (ประกาศตอนต้นสัปดาห์ ใช้คำนวณได้เลย)
export const EVENTS = {
  2: { known: { title: 'ราคาน้ำมันขึ้น', text: 'ค่ารถบรรทุกทั้งรถบริษัทและรถเช่าแพงขึ้น 20% ในสัปดาห์นี้', roadMult: 1.2 } },
  4: { known: { title: 'รถไฟเหมาขบวน', text: 'รถไฟสายใดที่ทีมส่งรวมครบ 40 ตันในสัปดาห์นี้ ค่ารถไฟของสายนั้นลด 25%', railBulk: { minTons: 40, mult: 0.75 } } }
};

// สำรับการ์ดพยากรณ์: สุ่มจั่วสัปดาห์ละ 2 ใบ (สัปดาห์ 2–4) ผลจริงเปิดตอนจบสัปดาห์
// delayOf(route) = วันที่เพิ่ม (ติดลบ = เร็วขึ้น), mult = คูณค่าขนส่งของโหมด, bonus = ค่าจ้างเพิ่มเมื่อถึงตรงเวลา
// dests = ปลายทางที่การ์ดนี้กระทบ (ใช้เลือกการ์ดให้ตรงกับงานของสัปดาห์)
const viaLaos = (r) => r.path !== 'air' && r.path.flat().some(k => k === 'NK' || k === 'VTE');
const hasLeg = (r, m, line) => r.legs.some(l => l[0] === m && (!line || l[2] === line));
const CN = ['SH', 'QD', 'KM'];
export const CARDS = [
  { id: 'storm', kind: 'bad', title: 'พายุเข้าภาคใต้', text: 'รถบรรทุกไปหาดใหญ่ ภูเก็ต และสิงคโปร์ ใช้เวลาเพิ่ม 3 วัน', prob: 0.5, dests: ['HY', 'PK', 'SG'],
    delayOf: (r) => hasLeg(r, 'road') && ['HY', 'PK', 'SG'].includes(r.id.split('-')[0]) ? 3 : 0 },
  { id: 'shport', kind: 'bad', title: 'ท่าเรือเซี่ยงไฮ้แออัด', text: 'เรือที่ไปหรือผ่านเซี่ยงไฮ้ ใช้เวลาเพิ่ม 4 วัน', prob: 0.4, dests: ['SH', 'QD'],
    delayOf: (r) => r.id === 'SH-sea' || r.id === 'QD-searail' ? 4 : 0 },
  { id: 'flood', kind: 'bad', title: 'น้ำท่วมภาคเหนือ', text: 'ถนนและรางไปเชียงใหม่ และรถบรรทุกเส้นทาง R3A ใช้เวลาเพิ่ม 2 วัน', prob: 0.4, dests: ['CM', 'KM', 'SH'],
    delayOf: (r) => (r.id === 'CM-road' || r.id === 'CM-rail' || r.id === 'KM-road' || r.id === 'SH-road') ? 2 : 0 },
  { id: 'nongkhai', kind: 'bad', title: 'ด่านหนองคายตรวจเข้ม', text: 'ทุกเส้นทางที่ข้ามไปลาวทางหนองคาย ใช้เวลาเพิ่ม 2 วัน', prob: 0.4, dests: ['VTE', 'HAN', 'KM', 'SH', 'QD'],
    delayOf: (r) => viaLaos(r) ? 2 : 0 },
  { id: 'derail', kind: 'bad', title: 'รถไฟสายใต้ตกราง', text: 'รถไฟสายใต้ทุกขบวน ใช้เวลาเพิ่ม 3 วัน', prob: 0.3, dests: ['HY', 'PK', 'SG'],
    delayOf: (r) => hasLeg(r, 'rail', 'south') ? 3 : 0 },
  { id: 'typhoon', kind: 'bad', title: 'ไต้ฝุ่นในทะเลจีนใต้', text: 'เรือไปฮานอยและจีน ใช้เวลาเพิ่ม 3 วัน', prob: 0.4, dests: ['HAN', 'SH', 'QD'],
    delayOf: (r) => hasLeg(r, 'ocean') && ['HAN', 'SH', 'QD'].includes(r.id.split('-')[0]) ? 3 : 0 },
  { id: 'sgport', kind: 'bad', title: 'ท่าเรือสิงคโปร์คิวยาว', text: 'เรือไปสิงคโปร์ ใช้เวลาเพิ่ม 2 วัน', prob: 0.4, dests: ['SG'],
    delayOf: (r) => r.id === 'SG-sea' ? 2 : 0 },
  { id: 'haze', kind: 'bad', title: 'หมอกควันภาคเหนือ', text: 'เที่ยวบินไปเชียงใหม่และคุนหมิง ใช้เวลาเพิ่ม 1 วัน', prob: 0.5, dests: ['CM', 'KM'],
    delayOf: (r) => r.path === 'air' && ['CM', 'KM'].includes(r.id.split('-')[0]) ? 1 : 0 },
  { id: 'fuel2', kind: 'cost', title: 'ค่าน้ำมันพุ่งอีกรอบ', text: 'ค่ารถบรรทุกทุกเที่ยวแพงขึ้น 25%', prob: 0.5, dests: ['CM', 'KK', 'HY', 'PK', 'VTE', 'HAN', 'SG', 'KM', 'SH'], mult: { road: 1.25 } },
  { id: 'oceanrate', kind: 'cost', title: 'ค่าระวางเรือขึ้น', text: 'ค่าเรือข้ามประเทศแพงขึ้น 30%', prob: 0.4, dests: ['HAN', 'SG', 'SH', 'QD'], mult: { ocean: 1.3 } },
  { id: 'airfee', kind: 'cost', title: 'ค่าธรรมเนียมการบินเพิ่ม', text: 'ค่าเครื่องบินแพงขึ้น 20%', prob: 0.5, dests: ['CM', 'PK', 'HY', 'SG', 'KM', 'SH', 'QD'], mult: { air: 1.2 } },
  { id: 'isanlane', kind: 'good', title: 'ทางหลวงสายอีสานเปิดเลนใหม่', text: 'ข่าวดี: รถบรรทุกไปขอนแก่นและเวียงจันทน์ ถึงเร็วขึ้น 1 วัน', prob: 0.5, dests: ['KK', 'VTE'],
    delayOf: (r) => (r.id === 'KK-road' || r.id === 'VTE-road') ? -1 : 0 },
  { id: 'fastlane', kind: 'good', title: 'ด่านศุลกากรช่องทางพิเศษ', text: 'ข่าวดี: เส้นทางข้ามแดนใช้เวลาลดลง 1 วันต่อด่าน', prob: 0.4, dests: ['VTE', 'HAN', 'SG', 'KM', 'SH', 'QD'],
    delayOf: (r) => -r.borders },
  { id: 'cnbonus', kind: 'good', title: 'ลูกค้าจีนให้โบนัส', text: 'ข่าวดี: งานไปจีนที่ถึงตรงเวลา ได้ค่าจ้างเพิ่ม 10%', prob: 0.5, dests: CN, bonus: { dests: CN, pct: 0.1 } }
];
export const cardById = (id) => CARDS.find(c => c.id === id);
export const CARD_WEEKS = [2, 3, 4];
export const CARDS_PER_WEEK = 2;

export const DAY_NAMES = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
