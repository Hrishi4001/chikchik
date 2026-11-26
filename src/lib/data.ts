import { Product, Order } from './types';

export const PINCODE_DATABASE: Record<string, { city: string; state: string; days: number }> = {
  '110001': { city: 'New Delhi', state: 'Delhi', days: 2 },
  '400001': { city: 'Mumbai', state: 'Maharashtra', days: 2 },
  '560001': { city: 'Bengaluru', state: 'Karnataka', days: 3 },
  '600001': { city: 'Chennai', state: 'Tamil Nadu', days: 3 },
  '700001': { city: 'Kolkata', state: 'West Bengal', days: 3 },
  '500001': { city: 'Hyderabad', state: 'Telangana', days: 3 },
  '380001': { city: 'Ahmedabad', state: 'Gujarat', days: 3 },
  '302001': { city: 'Jaipur', state: 'Rajasthan', days: 2 }
};

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_PRODUCTS: Product[] = [
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-1",
    "slug": "anti-nazar-jet-lighter",
    "title": "Anti Nazar",
    "subtitle": "Matchbox Label Series • Jet Flame",
    "fabric": "Matte printed metal case, jet-flame insert",
    "craft": "Matchbox Label Print",
    "color": "Nazar Red & Black",
    "colorHex": "#D7322B",
    "images": [
      "/images/products/anti-nazar-jet-lighter-1.jpg",
      "/images/products/anti-nazar-jet-lighter-2.jpg",
      "/images/products/anti-nazar-jet-lighter-3.jpg"
    ],
    "description": "Remember the nimbu-mirchi on every shop door and the scary face painted on the back of every truck? The Anti Nazar lighter wears that \"double protection\" with pride: a wide-eyed blue face on a bold red label, framed like a matchbox you would have found at the corner kirana in the 90s. A jet-flame lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by vintage Indian matchbox labels",
      "Matte metal case with textured honeycomb side panels",
      "Windproof jet-flame insert with a flip-top lid",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": true,
    "isNewArrival": false
  },
  {
    "price": 200,
    "category": "90s-nostalgia",
    "categoryLabel": "90's Nostalgia",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-2",
    "slug": "husn-ki-teeli-jet-lighter",
    "title": "Husn Ki Teeli",
    "subtitle": "Matchbox Label Series • Jet Flame",
    "fabric": "Matte printed metal case, jet-flame insert",
    "craft": "Matchbox Label Print",
    "color": "Sunset Orange",
    "colorHex": "#F08A24",
    "images": [
      "/images/products/husn-ki-teeli-jet-lighter-1.jpg",
      "/images/products/husn-ki-teeli-jet-lighter-2.jpg",
      "/images/products/husn-ki-teeli-jet-lighter-3.jpg"
    ],
    "description": "Straight out of a filmy poster: glossy lips holding a matchstick, a burst of orange sunrays and \"Husn ki Teeli\" in bold Devanagari. A cheeky nod to the safety-match boxes that once sat on every 90s kitchen shelf, now with a jet flame that lights first time. A jet-flame lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by vintage Indian matchbox labels",
      "Matte metal case with textured honeycomb side panels",
      "Windproof jet-flame insert with a flip-top lid",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": true,
    "isNewArrival": true
  },
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-3",
    "slug": "quality-eyes-jet-lighter",
    "title": "Quality Eyes",
    "subtitle": "Matchbox Label Series • Jet Flame",
    "fabric": "Matte printed metal case, jet-flame insert",
    "craft": "Matchbox Label Print",
    "color": "Matchbox Yellow",
    "colorHex": "#F2C230",
    "images": [
      "/images/products/quality-eyes-jet-lighter-1.jpg",
      "/images/products/quality-eyes-jet-lighter-2.jpg",
      "/images/products/quality-eyes-jet-lighter-3.jpg"
    ],
    "description": "Two kohl-lined eyes, a \"50s price 0-15 ps.\" stamp and \"Special Quality Safety Match\" wrapped all the way around. This one is for anyone who used to collect matchbox labels and swap them at school, back when 15 paise felt like a fortune. A jet-flame lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by vintage Indian matchbox labels",
      "Matte metal case with textured honeycomb side panels",
      "Windproof jet-flame insert with a flip-top lid",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-4",
    "slug": "king-deluxe-jet-lighter",
    "title": "King Deluxe",
    "subtitle": "Matchbox Label Series • Jet Flame",
    "fabric": "Matte printed metal case, jet-flame insert",
    "craft": "Matchbox Label Print",
    "color": "Royal Blue & Red",
    "colorHex": "#2BA7C9",
    "images": [
      "/images/products/king-deluxe-jet-lighter-1.jpg",
      "/images/products/king-deluxe-jet-lighter-2.jpg",
      "/images/products/king-deluxe-jet-lighter-3.jpg"
    ],
    "description": "A turbaned king with a curled moustache, \"Delux Quality Match\" in chunky letters and a printed price of 15 paise. The King Deluxe brings back the grand, hand-painted look of old South Indian matchbox art for a lighter that rules every table it sits on. A jet-flame lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by vintage Indian matchbox labels",
      "Matte metal case with textured honeycomb side panels",
      "Windproof jet-flame insert with a flip-top lid",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": true,
    "isNewArrival": false
  },
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-5",
    "slug": "tiger-jet-lighter",
    "title": "Tiger",
    "subtitle": "Matchbox Label Series • Jet Flame",
    "fabric": "Matte printed metal case, jet-flame insert",
    "craft": "Matchbox Label Print",
    "color": "Tiger Yellow",
    "colorHex": "#F2B630",
    "images": [
      "/images/products/tiger-jet-lighter-1.jpg",
      "/images/products/tiger-jet-lighter-2.jpg",
      "/images/products/tiger-jet-lighter-3.jpg"
    ],
    "description": "A roaring tiger leaping through swirling clouds under a red rising sun, styled like an old import-tea trade label. Bold, loud and a little wild, just like the stickers we used to slap on our school geometry boxes. A jet-flame lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by vintage Indian matchbox labels",
      "Matte metal case with textured honeycomb side panels",
      "Windproof jet-flame insert with a flip-top lid",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-6",
    "slug": "kolhapuri-flip-top-lighter",
    "title": "Kolhapuri",
    "subtitle": "Matchbox Label Series • Flip-Top",
    "fabric": "Matte printed metal case, flip-top lid",
    "craft": "Matchbox Label Print",
    "color": "Rani Pink",
    "colorHex": "#E0338A",
    "images": [
      "/images/products/kolhapuri-flip-top-lighter-1.jpg",
      "/images/products/kolhapuri-flip-top-lighter-2.jpg"
    ],
    "description": "Rani pink, lotus borders and a hand-drawn Kolhapuri chappal at the centre, with \"Handcrafted with love\" and \"Made in India\" in proud bazaar lettering. It looks like the label on a wedding-season gift box from the 90s, and makes just as good a present. A flip-top lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by vintage Indian matchbox labels",
      "Matte metal case with printed side panels",
      "Classic flip-top lid with a metal hinge",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-7",
    "slug": "407-lorry-flip-top-lighter",
    "title": "407 Lorry",
    "subtitle": "Truck Art Series • Flip-Top",
    "fabric": "Gloss printed metal case, flip-top lid",
    "craft": "Hand-Painted Truck Art Print",
    "color": "Highway Multicolour",
    "colorHex": "#E8622A",
    "images": [
      "/images/products/407-lorry-flip-top-lighter-1.jpg",
      "/images/products/407-lorry-flip-top-lighter-2.jpg",
      "/images/products/407-lorry-flip-top-lighter-3.jpg",
      "/images/products/407-lorry-flip-top-lighter-4.jpg",
      "/images/products/407-lorry-flip-top-lighter-5.jpg"
    ],
    "description": "The front of a fully decked-out 407 goods carrier, \"ChikChik Fire Roadlines\" across the cabin, Road King on the grille and an OK on the bumper. Flip it over for a peacock-blue tailgate with Horn OK Please in fat highway lettering, and a carved jharokha door running down the side. Every dhaba stop and night-highway drive, in your pocket. A flip-top lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by hand-painted Indian truck art",
      "Front, back and both sides printed: cabin, tailgate and side doors",
      "Classic flip-top lid with a metal hinge",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-8",
    "slug": "mexican-wrestler-flip-top-lighter",
    "title": "Mexican Wrestler",
    "subtitle": "Comic Art Series • Flip-Top",
    "fabric": "Printed metal case, flip-top lid",
    "craft": "Full-Wrap Comic Art Print",
    "color": "Luchador Green",
    "colorHex": "#2E8B57",
    "images": [
      "/images/products/mexican-wrestler-flip-top-lighter-1.jpg",
      "/images/products/mexican-wrestler-flip-top-lighter-2.jpg",
      "/images/products/mexican-wrestler-flip-top-lighter-3.jpg",
      "/images/products/mexican-wrestler-flip-top-lighter-4.jpg",
      "/images/products/mexican-wrestler-flip-top-lighter-5.jpg"
    ],
    "description": "A horned, green-masked luchador stares you down with glowing red eyes. Flip it over for the laced-up back of his mask, splattered after a hard bout, and look along the hinge edge for his pierced, chain-ringed ear. Bold comic-book colour wrapped around the whole case. A flip-top lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print in a bold comic-book style",
      "Front, back and both sides printed: mask face, laced back and pierced ear",
      "Classic flip-top lid with a metal hinge",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 200,
    "category": "rogg",
    "categoryLabel": "Rogg",
    "origin": "India",
    "sizes": [
      "One Size"
    ],
    "inStock": true,
    "stockCount": 25,
    "isHandwoven": false,
    "reviews": [],
    "rating": 0,
    "reviewCount": 0,
    "washCare": [
      "Refill only with the fuel recommended on the box",
      "Never leave a lit flame unattended; close the lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-9",
    "slug": "lucifer-flip-top-lighter",
    "title": "Lucifer",
    "subtitle": "Dark Art Series • Flip-Top",
    "fabric": "Printed metal case, flip-top lid",
    "craft": "Full-Wrap Dark Art Print",
    "color": "Hellfire Red & Purple",
    "colorHex": "#B3122B",
    "images": [
      "/images/products/lucifer-flip-top-lighter-1.jpg",
      "/images/products/lucifer-flip-top-lighter-2.jpg",
      "/images/products/lucifer-flip-top-lighter-3.jpg",
      "/images/products/lucifer-flip-top-lighter-4.jpg"
    ],
    "description": "Two faces of the devil, one lighter. On the front, a crimson goddess with a third eye blazing above a golden star, kohl-blue tears and jewelled earrings. Flip it over and a horned purple demon grins through a mouthful of gold teeth, clawing at a shower of dollar bills. Even the hinge edge is dressed in rubies and emeralds. A flip-top lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap print in a rich, painterly dark-art style",
      "Front, back and hinge edge printed: third-eye goddess, money demon and jewelled trim",
      "Classic flip-top lid with a metal hinge",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  }
];
