/* ───────────────────────────────────────────────────────────
   LOOPER — IMAGE SETTINGS
   Drop your pictures into the folders below and (if you use
   different file names) change the paths here. Save, and the
   page reloads by itself when you use Live Server.
   A missing file is fine: that card / row just stays plain.
   ─────────────────────────────────────────────────────────── */
window.LOOPER_CONFIG = {

  /* 10 floating cards in "Break the Loop" (top of the page).
     FRONT of each card — order = card 1 … card 10.
     Best size: 700 × 980 px (portrait 5:7). */
  heroCards: [
    'images/cards/01.jpg',
    'images/cards/02.jpg',
    'images/cards/03.jpg',
    'images/cards/04.jpg',
    'images/cards/05.jpg',
    'images/cards/06.jpg',
    'images/cards/07.jpg',
    'images/cards/08.jpg',
    'images/cards/09.jpg',
    'images/cards/10.jpg'
  ],

  /* BACK of the cards — ONE picture shared by all 10 cards
     (visible when a card turns around the far side of the loop).
     Same portrait size, 700 × 980 px. */
  cardBack: 'images/cards/back.jpg',

  /* 12 partner LOGOS for the "Our Partners" collage, in this order:
     01 #1 Bank · 02 #1 Transportation · 03 Most Trusted Insurance · 04 #2 Private University
     05 #3 Auto Parts · 06 #4 Oil Importer · 07 Dining & Work hub · 08 International Retail
     09 Real Estate · 10 Public School · 11 Sales & Marketing Consulting · 12 Global Pizza Brand
     Just drop 01.png … 12.png (or .svg / .jpg / .webp) into images/partners — no extension needed here.
     PNG/SVG with a transparent background looks best on the dark cards. */
  partners: [
    'images/partners/01',
    'images/partners/02',
    'images/partners/03',
    'images/partners/04',
    'images/partners/05',
    'images/partners/06',
    'images/partners/07',
    'images/partners/08',
    'images/partners/09',
    'images/partners/10',
    'images/partners/11',
    'images/partners/12'
  ],

  /* The small "Card images" / "Partner logos" buttons let you try pictures straight
     from the browser (stored only in your browser). They are hidden for visitors.
     To see them while you work, open the page with  #edit  at the end of the
     address (e.g. http://127.0.0.1:5500/#edit) or set this to true. */
  showUploader: false,

  /* 3 pictures for the Branding Work cards (optional). Without them the cards show
     the animated identity boards. Best size: 1200 x 900 px, landscape. */
  branding: [
    'images/branding/01.jpg',
    'images/branding/02.jpg',
    'images/branding/03.jpg'
  ],

  /* Photos for "Visual Stories We've Told" — a strip three photos high that slides sideways as you scroll.
     src   = the large copy, loaded only when a photo is opened (images/stories/NN.jpg, max 1800px)
     thumb = the small copy the strip is drawn from (images/stories/thumb/NN.jpg, about 400×500)
     title / caption (optional) = shown when a photo is opened; without a title it shows "NN / total"
     alt   = what a screen reader says. Made from the "visual stories" folder (see images/stories/sources.tsv
     for which original each number came from). The order below is shuffled so similar work doesn't bunch up. */
  stories: [
    { src:'images/stories/01.jpg', thumb:'images/stories/thumb/01.jpg', alt:'Looper social media creative 01' },
    { src:'images/stories/38.jpg', thumb:'images/stories/thumb/38.jpg', alt:'Looper social media creative 38' },
    { src:'images/stories/75.jpg', thumb:'images/stories/thumb/75.jpg', alt:'Looper social media creative 75' },
    { src:'images/stories/25.jpg', thumb:'images/stories/thumb/25.jpg', alt:'Looper social media creative 25' },
    { src:'images/stories/62.jpg', thumb:'images/stories/thumb/62.jpg', alt:'Looper social media creative 62' },
    { src:'images/stories/12.jpg', thumb:'images/stories/thumb/12.jpg', alt:'Looper social media creative 12' },
    { src:'images/stories/49.jpg', thumb:'images/stories/thumb/49.jpg', alt:'Looper social media creative 49' },
    { src:'images/stories/86.jpg', thumb:'images/stories/thumb/86.jpg', alt:'Looper social media creative 86' },
    { src:'images/stories/36.jpg', thumb:'images/stories/thumb/36.jpg', alt:'Looper social media creative 36' },
    { src:'images/stories/73.jpg', thumb:'images/stories/thumb/73.jpg', alt:'Looper social media creative 73' },
    { src:'images/stories/23.jpg', thumb:'images/stories/thumb/23.jpg', alt:'Looper social media creative 23' },
    { src:'images/stories/60.jpg', thumb:'images/stories/thumb/60.jpg', alt:'Looper social media creative 60' },
    { src:'images/stories/10.jpg', thumb:'images/stories/thumb/10.jpg', alt:'Looper social media creative 10' },
    { src:'images/stories/47.jpg', thumb:'images/stories/thumb/47.jpg', alt:'Looper social media creative 47' },
    { src:'images/stories/84.jpg', thumb:'images/stories/thumb/84.jpg', alt:'Looper social media creative 84' },
    { src:'images/stories/34.jpg', thumb:'images/stories/thumb/34.jpg', alt:'Looper social media creative 34' },
    { src:'images/stories/71.jpg', thumb:'images/stories/thumb/71.jpg', alt:'Looper social media creative 71' },
    { src:'images/stories/21.jpg', thumb:'images/stories/thumb/21.jpg', alt:'Looper social media creative 21' },
    { src:'images/stories/58.jpg', thumb:'images/stories/thumb/58.jpg', alt:'Looper social media creative 58' },
    { src:'images/stories/08.jpg', thumb:'images/stories/thumb/08.jpg', alt:'Looper social media creative 08' },
    { src:'images/stories/45.jpg', thumb:'images/stories/thumb/45.jpg', alt:'Looper social media creative 45' },
    { src:'images/stories/82.jpg', thumb:'images/stories/thumb/82.jpg', alt:'Looper social media creative 82' },
    { src:'images/stories/32.jpg', thumb:'images/stories/thumb/32.jpg', alt:'Looper social media creative 32' },
    { src:'images/stories/69.jpg', thumb:'images/stories/thumb/69.jpg', alt:'Looper social media creative 69' },
    { src:'images/stories/19.jpg', thumb:'images/stories/thumb/19.jpg', alt:'Looper social media creative 19' },
    { src:'images/stories/56.jpg', thumb:'images/stories/thumb/56.jpg', alt:'Looper social media creative 56' },
    { src:'images/stories/06.jpg', thumb:'images/stories/thumb/06.jpg', alt:'Looper social media creative 06' },
    { src:'images/stories/43.jpg', thumb:'images/stories/thumb/43.jpg', alt:'Looper social media creative 43' },
    { src:'images/stories/80.jpg', thumb:'images/stories/thumb/80.jpg', alt:'Looper social media creative 80' },
    { src:'images/stories/30.jpg', thumb:'images/stories/thumb/30.jpg', alt:'Looper social media creative 30' },
    { src:'images/stories/67.jpg', thumb:'images/stories/thumb/67.jpg', alt:'Looper social media creative 67' },
    { src:'images/stories/17.jpg', thumb:'images/stories/thumb/17.jpg', alt:'Looper social media creative 17' },
    { src:'images/stories/54.jpg', thumb:'images/stories/thumb/54.jpg', alt:'Looper social media creative 54' },
    { src:'images/stories/04.jpg', thumb:'images/stories/thumb/04.jpg', alt:'Looper social media creative 04' },
    { src:'images/stories/41.jpg', thumb:'images/stories/thumb/41.jpg', alt:'Looper social media creative 41' },
    { src:'images/stories/78.jpg', thumb:'images/stories/thumb/78.jpg', alt:'Looper social media creative 78' },
    { src:'images/stories/28.jpg', thumb:'images/stories/thumb/28.jpg', alt:'Looper social media creative 28' },
    { src:'images/stories/65.jpg', thumb:'images/stories/thumb/65.jpg', alt:'Looper social media creative 65' },
    { src:'images/stories/15.jpg', thumb:'images/stories/thumb/15.jpg', alt:'Looper social media creative 15' },
    { src:'images/stories/52.jpg', thumb:'images/stories/thumb/52.jpg', alt:'Looper social media creative 52' },
    { src:'images/stories/02.jpg', thumb:'images/stories/thumb/02.jpg', alt:'Looper social media creative 02' },
    { src:'images/stories/39.jpg', thumb:'images/stories/thumb/39.jpg', alt:'Looper social media creative 39' },
    { src:'images/stories/76.jpg', thumb:'images/stories/thumb/76.jpg', alt:'Looper social media creative 76' },
    { src:'images/stories/26.jpg', thumb:'images/stories/thumb/26.jpg', alt:'Looper social media creative 26' },
    { src:'images/stories/63.jpg', thumb:'images/stories/thumb/63.jpg', alt:'Looper social media creative 63' },
    { src:'images/stories/13.jpg', thumb:'images/stories/thumb/13.jpg', alt:'Looper social media creative 13' },
    { src:'images/stories/50.jpg', thumb:'images/stories/thumb/50.jpg', alt:'Looper social media creative 50' },
    { src:'images/stories/87.jpg', thumb:'images/stories/thumb/87.jpg', alt:'Looper social media creative 87' },
    { src:'images/stories/37.jpg', thumb:'images/stories/thumb/37.jpg', alt:'Looper social media creative 37' },
    { src:'images/stories/74.jpg', thumb:'images/stories/thumb/74.jpg', alt:'Looper social media creative 74' },
    { src:'images/stories/24.jpg', thumb:'images/stories/thumb/24.jpg', alt:'Looper social media creative 24' },
    { src:'images/stories/61.jpg', thumb:'images/stories/thumb/61.jpg', alt:'Looper social media creative 61' },
    { src:'images/stories/11.jpg', thumb:'images/stories/thumb/11.jpg', alt:'Looper social media creative 11' },
    { src:'images/stories/48.jpg', thumb:'images/stories/thumb/48.jpg', alt:'Looper social media creative 48' },
    { src:'images/stories/85.jpg', thumb:'images/stories/thumb/85.jpg', alt:'Looper social media creative 85' },
    { src:'images/stories/35.jpg', thumb:'images/stories/thumb/35.jpg', alt:'Looper social media creative 35' },
    { src:'images/stories/72.jpg', thumb:'images/stories/thumb/72.jpg', alt:'Looper social media creative 72' },
    { src:'images/stories/22.jpg', thumb:'images/stories/thumb/22.jpg', alt:'Looper social media creative 22' },
    { src:'images/stories/59.jpg', thumb:'images/stories/thumb/59.jpg', alt:'Looper social media creative 59' },
    { src:'images/stories/09.jpg', thumb:'images/stories/thumb/09.jpg', alt:'Looper social media creative 09' },
    { src:'images/stories/46.jpg', thumb:'images/stories/thumb/46.jpg', alt:'Looper social media creative 46' },
    { src:'images/stories/83.jpg', thumb:'images/stories/thumb/83.jpg', alt:'Looper social media creative 83' },
    { src:'images/stories/33.jpg', thumb:'images/stories/thumb/33.jpg', alt:'Looper social media creative 33' },
    { src:'images/stories/70.jpg', thumb:'images/stories/thumb/70.jpg', alt:'Looper social media creative 70' },
    { src:'images/stories/20.jpg', thumb:'images/stories/thumb/20.jpg', alt:'Looper social media creative 20' },
    { src:'images/stories/57.jpg', thumb:'images/stories/thumb/57.jpg', alt:'Looper social media creative 57' },
    { src:'images/stories/07.jpg', thumb:'images/stories/thumb/07.jpg', alt:'Looper social media creative 07' },
    { src:'images/stories/44.jpg', thumb:'images/stories/thumb/44.jpg', alt:'Looper social media creative 44' },
    { src:'images/stories/81.jpg', thumb:'images/stories/thumb/81.jpg', alt:'Looper social media creative 81' },
    { src:'images/stories/31.jpg', thumb:'images/stories/thumb/31.jpg', alt:'Looper social media creative 31' },
    { src:'images/stories/68.jpg', thumb:'images/stories/thumb/68.jpg', alt:'Looper social media creative 68' },
    { src:'images/stories/18.jpg', thumb:'images/stories/thumb/18.jpg', alt:'Looper social media creative 18' },
    { src:'images/stories/55.jpg', thumb:'images/stories/thumb/55.jpg', alt:'Looper social media creative 55' },
    { src:'images/stories/05.jpg', thumb:'images/stories/thumb/05.jpg', alt:'Looper social media creative 05' },
    { src:'images/stories/42.jpg', thumb:'images/stories/thumb/42.jpg', alt:'Looper social media creative 42' },
    { src:'images/stories/79.jpg', thumb:'images/stories/thumb/79.jpg', alt:'Looper social media creative 79' },
    { src:'images/stories/29.jpg', thumb:'images/stories/thumb/29.jpg', alt:'Looper social media creative 29' },
    { src:'images/stories/66.jpg', thumb:'images/stories/thumb/66.jpg', alt:'Looper social media creative 66' },
    { src:'images/stories/16.jpg', thumb:'images/stories/thumb/16.jpg', alt:'Looper social media creative 16' },
    { src:'images/stories/53.jpg', thumb:'images/stories/thumb/53.jpg', alt:'Looper social media creative 53' },
    { src:'images/stories/03.jpg', thumb:'images/stories/thumb/03.jpg', alt:'Looper social media creative 03' },
    { src:'images/stories/40.jpg', thumb:'images/stories/thumb/40.jpg', alt:'Looper social media creative 40' },
    { src:'images/stories/77.jpg', thumb:'images/stories/thumb/77.jpg', alt:'Looper social media creative 77' },
    { src:'images/stories/27.jpg', thumb:'images/stories/thumb/27.jpg', alt:'Looper social media creative 27' },
    { src:'images/stories/64.jpg', thumb:'images/stories/thumb/64.jpg', alt:'Looper social media creative 64' },
    { src:'images/stories/14.jpg', thumb:'images/stories/thumb/14.jpg', alt:'Looper social media creative 14' },
    { src:'images/stories/51.jpg', thumb:'images/stories/thumb/51.jpg', alt:'Looper social media creative 51' }
  ],

  /* 9 hover images for "Services We Offer", in the same order as the rows:
     01 Social Media · 02 Digital Marketing · 03 Photo & Video Production
     04 Branding · 05 Graphic & Motion Design · 06 E-commerce
     07 Integrated Campaigns · 08 Print & Packaging · 09 Web Development
     Best size: 900 × 1200 px (portrait 3:4). */
  services: [
    'images/services/01.jpg',
    'images/services/02.jpg',
    'images/services/03.jpg',
    'images/services/04.jpg',
    'images/services/05.jpg',
    'images/services/06.jpg',
    'images/services/07.jpg',
    'images/services/08.jpg',
    'images/services/09.jpg'
  ]
};
