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
    "id": "ck-7",
    "slug": "road-king-flip-top-lighter",
    "title": "Road King",
    "subtitle": "Truck Art Series • Flip-Top",
    "fabric": "Gloss printed metal case, flip-top lid",
    "craft": "Hand-Painted Truck Art Print",
    "color": "Highway Multicolour",
    "colorHex": "#E8622A",
    "images": [
      "/images/products/407-lorry-flip-top-lighter-1.jpg",
      "/images/products/407-lorry-flip-top-lighter-2.jpg",
      "/images/products/407-lorry-flip-top-lighter-3.jpg"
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
      "/images/products/mexican-wrestler-flip-top-lighter-3.jpg"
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
      "/images/products/lucifer-flip-top-lighter-3.jpg"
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
    "id": "ck-10",
    "slug": "shehenshah-jet-lighter",
    "title": "Shehenshah",
    "subtitle": "Bollywood Matchbox Series • Jet Flame",
    "fabric": "Matte printed metal case, jet-flame insert",
    "craft": "Matchbox Label Print",
    "color": "Crimson & Gold",
    "colorHex": "#9E2A2B",
    "images": [
      "/images/products/shehenshah-jet-lighter-1.jpg",
      "/images/products/shehenshah-jet-lighter-2.jpg",
      "/images/products/shehenshah-jet-lighter-3.jpg"
    ],
    "description": "Two legends of Hindi cinema on one pocket lighter. On the front, a vintage \"Shehenshah Safety Matches\" label starring Amitabh with the iconic line \"मैं आज भी फेंके हुए पैसे नहीं उठाता!\". Flip it over for a retro Bollywood Queen poster on bright yellow and crimson, framed by red honeycomb striker sides. A windproof jet-flame lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Double-sided vintage Bollywood matchbox & poster print",
      "Matte metal case with red dotted matchbox striker side panels",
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
    "id": "ck-11",
    "slug": "leopard-print-flip-top-lighter",
    "title": "Leopard Print",
    "subtitle": "Wild Fur Series • Flip-Top",
    "fabric": "Printed metal case, flip-top lid",
    "craft": "Full-Wrap Pattern Print",
    "color": "Amber Leopard",
    "colorHex": "#E06A00",
    "images": [
      "/images/products/leopard-print-flip-top-lighter-1.jpg",
      "/images/products/leopard-print-flip-top-lighter-2.jpg",
      "/images/products/leopard-print-flip-top-lighter-3.jpg"
    ],
    "description": "Rich amber-orange leopard print wrapped uniformly around a classic brushed-chrome flip-top lighter. Front, back, top lid and hinge side carry the exact continuous fur-textured rosette pattern without a break. A flip-top lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap uniform leopard print across front, back, top and sides",
      "Brushed-chrome top, bottom and hinge trim",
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
    "id": "ck-12",
    "slug": "thermal-flip-top-lighter",
    "title": "Thermal Stage",
    "subtitle": "Infrared Live Series • Flip-Top",
    "fabric": "Printed metal case, flip-top lid",
    "craft": "Full-Wrap Thermal Art Print",
    "color": "Infrared Neon",
    "colorHex": "#FF2A00",
    "images": [
      "/images/products/thermal-flip-top-lighter-1.jpg",
      "/images/products/thermal-flip-top-lighter-2.jpg",
      "/images/products/thermal-flip-top-lighter-3.jpg"
    ],
    "description": "Captured in blazing infrared heat-map colour, a live stage takeover wraps edge-to-edge across the entire metal case—molten reds and oranges burning against electric cyan and deep cobalt blue. A full-wrap flip-top lighter that arrives gift-boxed.",
    "craftsmanshipDetails": [
      "Full-wrap edge-to-edge thermal camera concert print",
      "Front and back printed continuously from left to right across the lid and body",
      "Classic flip-top lid with a 5-barrel metal hinge",
      "Arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  }
];
