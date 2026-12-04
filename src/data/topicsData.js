// Turns on the four detail tabs (rules, venue, scoring, agenda) in the topic modal.
export const topicDetailsReady = true;

// Every detail comes from the program book (สุจิบัตร TTA 2027); dates are written in B.E. (2570).
// Heavy modal texts (rules, scoring, agendas) live in topicDetailsData.js so the initial page bundle
// stays small and fast; resolveTopicDetails merges them on demand when a topic modal opens.
// venue/building are what the topic modal shows; buildingCode is the label on the campus
// master-plan map (S/N codes) where the marker sits. A group's building overrides the card's in the
// modal; a group's buildingCode also places it on the venues map on its own.
// Cards sit on the circuit line in Topics.jsx: mapX/mapY is a card's top-left corner in the
// 1100×680 drawing (leftPct/topPct are the same point as percentages), four cards per row.
const teachingGroups = (subjects) => subjects.map((s) => ({ name: `กลุ่มสาขาวิชา${s}` }));

const practiceGroups = [
  {
    name: 'กลุ่มสาขาวิชาไฟฟ้า',
    building: 'อาคาร S13 (ห้องแข่งขันและห้องพักคอยรอประกาศ)'
  },
  {
    name: 'กลุ่มสาขาวิชาอุตสาหการ',
    building: 'โรงฝึกงานสาขาวิชาครุศาสตร์อุตสาหการ อาคาร S13 ชั้น 1'
  },
  {
    name: 'กลุ่มสาขาวิชาโยธา',
    building: 'ลานปูน ชั้น 3 อาคาร S13'
  },
  {
    name: 'กลุ่มสาขาวิชาเครื่องกล',
    building: 'โรงฝึกงานสาขาวิชาครุศาสตร์เครื่องกล อาคาร S13 ชั้น 1'
  }
];

const cultureVenue = 'ชั้น 3 อาคารพระจอมเกล้าราชานุสรณ์ 190 ปี';

const cultureGroups = [
  {
    name: 'ประกวดร้องเพลงลูกทุ่ง',
    teamLabel: 'เดี่ยว · 1 คน',
    buildingCode: 'S14',
    building: cultureVenue
  },
  {
    name: 'แดนเซอร์จินตลีลา',
    teamLabel: 'ทีม · สูงสุด 16 คน',
    buildingCode: 'S14',
    building: cultureVenue
  }
];

export const topicsData = [
  {
    id: 1,
    n: '01',
    name: 'สอนทฤษฎี',
    sub: '5 กลุ่มสาขาวิชา',
    kind: 'teach',
    groups: teachingGroups(['ไฟฟ้า', 'อุตสาหการ', 'โยธา', 'เครื่องกล', 'คอมพิวเตอร์']),
    venue: 'อาคารเรียนรวม 3 (อาคาร S13)',
    buildingCode: 'S13',
    building: 'อาคาร S13 แยกห้องตามกลุ่มสาขาวิชา (เลขห้องรอประกาศ)',
    date: '7 ก.พ. 2570',
    icon: 'co_present',
    mascot: '/assets/mascots/theory.webp',
    tone: 'orange',
    type: 'ทีม',
    people: '2 คน',
    desc: 'การแข่งขันทักษะการสอนภาคทฤษฎี แบ่งออกเป็น 5 กลุ่มสาขาวิชา ผู้แข่งขันออกแบบแผนการสอนและสาธิตการสอนต่อคณะกรรมการ',
    mapX: 0,
    mapY: 30,
    leftPct: '0%',
    topPct: '4.41%'
  },
  {
    id: 2,
    n: '02',
    name: 'สอนปฏิบัติ',
    sub: '4 กลุ่มสาขาวิชา',
    kind: 'teach',
    groups: practiceGroups,
    venue: 'อาคารเรียนรวม 3 (อาคาร S13)',
    buildingCode: 'S13',
    building: 'อาคาร S13 ชั้น 1 และชั้น 3',
    date: '7 ก.พ. 2570',
    icon: 'engineering',
    mascot: '/assets/mascots/practice.webp',
    tone: 'blue',
    type: 'ทีม',
    people: '2 คน',
    desc: 'การแข่งขันทักษะการสอนภาคปฏิบัติ 4 กลุ่มสาขาวิชา เน้นการสาธิตงานปฏิบัติ ความปลอดภัย และการประเมินผลผู้เรียน',
    mapX: 230,
    mapY: 105,
    leftPct: '20.91%',
    topPct: '15.44%'
  },
  {
    id: 3,
    n: '03',
    name: 'ศิลปวัฒนธรรม',
    sub: 'การแข่งขันศิลปวัฒนธรรม 2 รายการ',
    kind: 'arts',
    groups: cultureGroups,
    venue: 'อาคารพระจอมเกล้าราชานุสรณ์ 190 ปี',
    buildingCode: 'S14',
    building: cultureVenue,
    date: '6 ก.พ. 2570 เวลา 15.00 น.',
    icon: 'theater_comedy',
    mascot: '/assets/mascots/culture.webp',
    tone: 'orange',
    type: 'เดี่ยวและทีม',
    people: '1–10 คน',
    desc: 'การแข่งขันด้านศิลปวัฒนธรรม 2 รายการ ได้แก่ ประกวดร้องเพลงลูกทุ่ง และแดนเซอร์จินตลีลา สะท้อนคุณค่าของวิชาชีพครู',
    mapX: 460,
    mapY: 30,
    leftPct: '41.82%',
    topPct: '4.41%'
  },
  {
    id: 4,
    n: '04',
    name: 'สื่อสร้างสรรค์',
    sub: 'การแข่งขันประเภทสื่อสร้างสรรค์',
    kind: 'media',
    venue: 'อาคารการเรียนรู้พหุวิทยาการ (LX)',
    buildingCode: 'N16',
    building: 'ห้อง Auditorium ชั้น 3 อาคาร LX',
    date: '6 ก.พ. 2570 เวลา 13.00 น.',
    icon: 'movie',
    mascot: '/assets/mascots/clip.webp',
    tone: 'blue',
    type: 'ทีม',
    people: '3–5 คน',
    desc: 'ผลิตสื่อสร้างสรรค์ (คลิปวิดีโอ) หัวข้อ “ครูช่างดิจิทัล ก้าวสู่ความยั่งยืน” พร้อมเผยแพร่ทาง TikTok เพื่อชิงรางวัล Popular Vote',
    mapX: 690,
    mapY: 105,
    leftPct: '62.73%',
    topPct: '15.44%'
  },
  {
    id: 5,
    n: '05',
    name: 'Hardware',
    sub: 'นวัตกรรมฮาร์ดแวร์',
    kind: 'innov',
    venue: 'อาคารการเรียนรู้พหุวิทยาการ (LX)',
    buildingCode: 'N16',
    building: 'ห้อง Auditorium และโถง N16-314 ชั้น 3 อาคาร LX',
    date: '7 ก.พ. 2570',
    icon: 'memory',
    mascot: '/assets/mascots/hardware.webp',
    tone: 'orange',
    type: 'ทีม',
    people: '3 คน',
    desc: 'ออกแบบและสร้างชุดฝึกหรืออุปกรณ์ฮาร์ดแวร์เพื่อการเรียนการสอน พร้อมนำเสนอการใช้งานจริง',
    mapX: 920,
    mapY: 30,
    leftPct: '83.64%',
    topPct: '4.41%'
  },
  {
    id: 6,
    n: '06',
    name: 'Software',
    sub: 'นวัตกรรมซอฟต์แวร์',
    kind: 'innov',
    venue: 'อาคารเรียนรวม 3 (อาคาร S13)',
    buildingCode: 'S13',
    building: 'ห้อง 30608 และ 30609',
    date: '6 ก.พ. 2570 เวลา 13.30 น.',
    icon: 'code_blocks',
    mascot: '/assets/mascots/software.webp',
    tone: 'blue',
    type: 'ทีม',
    people: 'ไม่เกิน 3 คน',
    desc: 'พัฒนาซอฟต์แวร์ แอปพลิเคชัน หรือสื่อดิจิทัลเพื่อส่งเสริมการเรียนรู้',
    mapX: 60,
    mapY: 360,
    leftPct: '5.45%',
    topPct: '52.94%'
  },
  {
    id: 7,
    n: '07',
    name: 'Robot',
    sub: 'หุ่นยนต์เก็บและคัดแยกขยะ',
    kind: 'innov',
    venue: 'อาคารเรียนรวม 3 (อาคาร S13)',
    buildingCode: 'S13',
    building: 'ชั้น 5 อาคาร S13',
    date: '6–7 ก.พ. 2570',
    icon: 'smart_toy',
    mascot: '/assets/mascots/robot.webp',
    tone: 'orange',
    type: 'ทีม',
    people: 'ไม่เกิน 3 คน',
    desc: 'ออกแบบ ประกอบ และเขียนโปรแกรมหุ่นยนต์อัตโนมัติให้เก็บและคัดแยกขยะตามภารกิจที่กำหนด',
    mapX: 340,
    mapY: 455,
    leftPct: '30.91%',
    topPct: '66.91%'
  },
  {
    id: 8,
    n: '08',
    name: 'Research',
    sub: 'นวัตกรรมงานวิจัยในชั้นเรียน',
    kind: 'innov',
    venue: 'อาคารการเรียนรู้พหุวิทยาการ (LX)',
    buildingCode: 'N16',
    building: 'ห้อง N16-304 – N16-306 และจุดจัดแสดงนิทรรศการ ชั้น 3 อาคาร LX',
    date: '7 ก.พ. 2570',
    icon: 'plagiarism',
    mascot: '/assets/mascots/research.webp',
    tone: 'blue',
    type: 'ทีม',
    people: 'ไม่เกิน 3 คน',
    desc: 'นำเสนอนวัตกรรมงานวิจัยในชั้นเรียนด้านครุศาสตร์อุตสาหกรรมและเทคโนโลยีการศึกษา',
    mapX: 620,
    mapY: 360,
    leftPct: '56.36%',
    topPct: '52.94%'
  },
  {
    id: 9,
    n: '09',
    name: 'Pitching',
    sub: 'การเป็นผู้ประกอบการ',
    kind: 'media',
    venue: 'อาคารเรียนรวม 3 (อาคาร S13)',
    buildingCode: 'S13',
    building: 'หอเกียรติยศ (Hall of Fame) ชั้น 8 และห้องพัก CB30804',
    date: '6–7 ก.พ. 2570',
    icon: 'record_voice_over',
    mascot: '/assets/mascots/pitching.webp',
    tone: 'orange',
    type: 'ทีม',
    people: 'ไม่เกิน 3 คน',
    desc: 'นำเสนอแนวคิดธุรกิจหรือนวัตกรรมที่พัฒนาเป็น Startup ได้ ภายใต้แนวคิด Innovation for Sustainable Future: From Campus to Startup',
    mapX: 900,
    mapY: 455,
    leftPct: '81.82%',
    topPct: '66.91%'
  }
];

export const statsData = [
  { id: 1, label: 'รายการแข่งขัน', target: 17, theme: 'gradient-orange' },
  { id: 2, label: 'ผู้แข่งขัน', target: 370, theme: 'white-orange' },
  { id: 3, label: 'ผู้ควบคุมทีม', target: 157, theme: 'gradient-blue' },
  { id: 4, label: 'ลงทะเบียนเข้าร่วม', target: 138, theme: 'white-blue' },
  { id: 5, label: 'รวมทั้งหมด', target: 665, theme: 'gradient-dark' }
];
