// Buildings shown on the campus map (public/assets/kmutt-campus-map.webp, rendered from the
// original SVG kept in design/originals/). x and y are the position of the building's label on the
// map, as a percentage of the map image's width and height. Which competitions each building hosts comes from buildingCode in topicsData.
// Venues come from the program book (สุจิบัตร TTA 2027). The team confirmed that S13 is อาคารเรียนรวม 3
// (home of คณะครุศาสตร์อุตสาหกรรมและเทคโนโลยี) and S14 is อาคารพระจอมเกล้าราชานุสรณ์ 190 ปี.
export const venuesIsSample = false;

// `cb` is the building's everyday name, shown after the map code, e.g. "อาคาร N16 (อาคาร LX)".
export const venueBuildings = [
  { code: 'S13', cb: 'อาคารเรียนรวม 3', x: 31.5, y: 13.8 },
  { code: 'S14', cb: 'อาคาร 190 ปี', x: 40.8, y: 14.3 },
  { code: 'N16', cb: 'อาคาร LX', x: 57.3, y: 26.5 }
];
