// Slides for the banner slider below the hero. พี่เอ็ม is designing the real banners.
// Until then each slide shows a placeholder in its theme. To use a real banner, put the file in
// public/banners/ and add `image: '/banners/<file>'` (recommended size 1920×600, ratio 16:5).
// Phones show only the centre 16:9 of each banner (taller, easier to read), so keep the logo and any
// text inside the middle 56% of the width (for 2560×800: x 569–1991).
// `alt` describes the banner for screen readers once an image is in place.
// `hidden: true` keeps a slide out of the slider until its banner file arrives.
export const bannersData = [
  {
    id: 'event',
    title: 'ชื่องาน',
    subtitle: 'Thailand Teaching Academy Award 2027 (TTA ครั้งที่ 13)',
    icon: 'campaign',
    theme: 'brand',
    image: '/assets/website-cover.webp',
    alt: 'Thailand Teaching Academy Award 2027 ครั้งที่ 13'
  },
  {
    id: 'royal-trophy',
    title: 'ถ้วยพระราชทาน',
    subtitle: 'รางวัลถ้วยพระราชทานสำหรับสถาบันชนะเลิศ',
    icon: 'emoji_events',
    theme: 'gold',
    alt: 'ถ้วยพระราชทาน',
    hidden: true // waiting for the real banner file
  }
];
