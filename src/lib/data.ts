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
    "price": 499,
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
      "Refill only with standard liquid lighter fluid (petrol/naphtha)—do not use butane gas",
      "Replace flint and wick as needed for a crisp spark and steady flame",
      "Never leave a lit flame unattended; close the flip-top lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-4",
    "slug": "king-deluxe-jet-lighter",
    "title": "King Deluxe",
    "subtitle": "Matchbox Label Series • Flip-Top Flint",
    "editionNumber": "01/07",
    "editionSize": 500,
    "isPreorder": true,
    "preorderShipWindow": "Dispatches next week",
    "tagline": "Printed price: 15 paise. Pure pocket royalty.",
    "fabric": "Matte brass-tone metal case, removable flint insert",
    "craft": "Matchbox Label Print",
    "color": "Royal Blue & Red",
    "colorHex": "#2BA7C9",
    "images": [
      "/images/products/king-deluxe-jet-lighter-1.jpg",
      "/images/products/king-deluxe-jet-lighter-2.jpg",
      "/images/products/king-deluxe-jet-lighter-3.jpg",
      "/images/products/king-deluxe-jet-lighter-4.jpg"
    ],
    "description": "Look at this one—a turbaned king with a curled moustache, \"Delux Quality Match\" in fat vintage letters, and a printed price of 15 paise. Pure old South Indian matchbox royalty, put on solid metal so it rules whatever table you drop it on. Windproof flip-top flint lighter with that crisp metal click, and I send it to you boxed and ready to gift.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by vintage Indian matchbox labels",
      "Matte metal case with textured honeycomb striker side panels",
      "Windproof flip-top flint-wheel insert with perforated chimney",
      "Refillable liquid-fuel insert; arrives in a gift-ready box"
    ],
    "isBestseller": true,
    "isNewArrival": false
  },
  {
    "price": 499,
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
      "Refill only with standard liquid lighter fluid (petrol/naphtha)—do not use butane gas",
      "Replace flint and wick as needed for a crisp spark and steady flame",
      "Never leave a lit flame unattended; close the flip-top lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-7",
    "slug": "road-king-flip-top-lighter",
    "title": "Road King",
    "subtitle": "Truck Art Series • Flip-Top Flint",
    "editionNumber": "02/07",
    "editionSize": 500,
    "isPreorder": true,
    "preorderShipWindow": "Dispatches next week",
    "tagline": "Horn OK Please — the loudest ₹499 flex on any table.",
    "fabric": "Gloss printed metal case, removable flint insert",
    "craft": "Truck Art Print",
    "color": "Highway Multicolour",
    "colorHex": "#E8622A",
    "images": [
      "/images/products/407-lorry-flip-top-lighter-1.jpg",
      "/images/products/407-lorry-flip-top-lighter-2.jpg",
      "/images/products/407-lorry-flip-top-lighter-3.jpg",
      "/images/products/407-lorry-flip-top-lighter-4.jpg"
    ],
    "description": "Hold this one up—the front of a fully decked-out 407 goods carrier, \"ChikChik Fire Roadlines\" across the cabin, Road King on the grille, and an OK right on the bumper. Turn it over: peacock-blue tailgate with Horn OK Please in thick highway lettering, plus a carved jharokha door running down the side. Every dhaba stop and midnight highway run, right in your pocket. Classic flip-top, packed in a gift box for you.",
    "craftsmanshipDetails": [
      "Full-wrap print inspired by classic Indian truck art",
      "Front, back and both sides printed: cabin, tailgate and side doors",
      "Windproof flip-top flint-wheel insert with metal hinge",
      "Refillable liquid-fuel insert; arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 499,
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
      "Refill only with standard liquid lighter fluid (petrol/naphtha)—do not use butane gas",
      "Replace flint and wick as needed for a crisp spark and steady flame",
      "Never leave a lit flame unattended; close the flip-top lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-8",
    "slug": "mexican-wrestler-flip-top-lighter",
    "title": "Mexican Wrestler",
    "subtitle": "Comic Art Series • Flip-Top Flint",
    "editionNumber": "03/07",
    "editionSize": 500,
    "isPreorder": true,
    "preorderShipWindow": "Dispatches next week",
    "tagline": "Careful, this one stares right back.",
    "fabric": "Printed metal case, removable flint insert",
    "craft": "Full-Wrap Comic Art Print",
    "color": "Luchador Green",
    "colorHex": "#2E8B57",
    "images": [
      "/images/products/mexican-wrestler-flip-top-lighter-1.jpg",
      "/images/products/mexican-wrestler-flip-top-lighter-2.jpg",
      "/images/products/mexican-wrestler-flip-top-lighter-3.jpg",
      "/images/products/mexican-wrestler-flip-top-lighter-4.jpg"
    ],
    "description": "Careful, this guy stares right back—a horned, green-masked luchador with glowing red eyes. Turn it around and you'll see the laced-up back of his mask after a rough bout, and peek at the hinge edge for his pierced, chain-ringed ear. Loud comic-book ink wrapped all the way around solid metal. Classic flip-top, comes boxed and ready to hand over.",
    "craftsmanshipDetails": [
      "Full-wrap print in a bold comic-book style",
      "Front, back and both sides printed: mask face, laced back and pierced ear",
      "Windproof flip-top flint-wheel insert with metal hinge",
      "Refillable liquid-fuel insert; arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 499,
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
      "Refill only with standard liquid lighter fluid (petrol/naphtha)—do not use butane gas",
      "Replace flint and wick as needed for a crisp spark and steady flame",
      "Never leave a lit flame unattended; close the flip-top lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-9",
    "slug": "lucifer-flip-top-lighter",
    "title": "Lucifer",
    "subtitle": "Dark Art Series • Flip-Top Flint",
    "editionNumber": "04/07",
    "editionSize": 500,
    "isPreorder": true,
    "preorderShipWindow": "Dispatches next week",
    "tagline": "Two faces of trouble, wrapped in solid metal.",
    "fabric": "Printed metal case, removable flint insert",
    "craft": "Full-Wrap Dark Art Print",
    "color": "Hellfire Red & Purple",
    "colorHex": "#B3122B",
    "images": [
      "/images/products/lucifer-flip-top-lighter-1.jpg",
      "/images/products/lucifer-flip-top-lighter-2.jpg",
      "/images/products/lucifer-flip-top-lighter-3.jpg",
      "/images/products/lucifer-flip-top-lighter-4.jpg"
    ],
    "description": "Two faces of trouble on one lighter—look closely. On the front, a crimson goddess with a third eye blazing above a golden star, kohl-blue tears and jewelled earrings. Flip it over and a horned purple demon grins back with gold teeth, clawing at flying dollar bills. Even the hinge edge is dressed in rubies and emeralds. Solid metal flip-top, comes in a gift box.",
    "craftsmanshipDetails": [
      "Full-wrap print in a rich, painterly dark-art style",
      "Front, back and hinge edge printed: third-eye goddess, money demon and jewelled trim",
      "Windproof flip-top flint-wheel insert with metal hinge",
      "Refillable liquid-fuel insert; arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 499,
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
      "Refill only with standard liquid lighter fluid (petrol/naphtha)—do not use butane gas",
      "Replace flint and wick as needed for a crisp spark and steady flame",
      "Never leave a lit flame unattended; close the flip-top lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-10",
    "slug": "shehenshah-jet-lighter",
    "title": "Shehenshah",
    "subtitle": "Bollywood Matchbox Series • Flip-Top Flint",
    "editionNumber": "05/07",
    "editionSize": 500,
    "isPreorder": true,
    "preorderShipWindow": "Dispatches next week",
    "tagline": "Two legends of Bollywood. One collectible piece.",
    "fabric": "Matte printed metal case, removable flint insert",
    "craft": "Matchbox Label Print",
    "color": "Crimson & Gold",
    "colorHex": "#9E2A2B",
    "images": [
      "/images/products/shehenshah-jet-lighter-1.jpg",
      "/images/products/shehenshah-jet-lighter-2.jpg",
      "/images/products/shehenshah-jet-lighter-3.jpg",
      "/images/products/shehenshah-jet-lighter-4.jpg"
    ],
    "description": "Two legends of Hindi cinema in the palm of your hand. On the front, a vintage \"Shehenshah Safety Matches\" label starring Amitabh with the classic line \"मैं आज भी फेंके हुए पैसे नहीं उठाता!\". Flip it over for a loud Bollywood Queen poster on bright yellow and crimson, framed by red honeycomb striker sides. Windproof flip-top flint lighter with that classic metal click, packed in a gift box for you.",
    "craftsmanshipDetails": [
      "Double-sided vintage Bollywood matchbox & poster print",
      "Matte crimson metal case with honeycomb matchbox striker side panels",
      "Windproof flip-top flint-wheel insert with perforated chimney",
      "Refillable liquid-fuel insert; arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 499,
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
      "Refill only with standard liquid lighter fluid (petrol/naphtha)—do not use butane gas",
      "Replace flint and wick as needed for a crisp spark and steady flame",
      "Never leave a lit flame unattended; close the flip-top lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-13",
    "slug": "jager-bomb-flip-top-lighter",
    "title": "Jager Bomb",
    "subtitle": "Bar Edition Series • Flip-Top Flint",
    "editionNumber": "06/07",
    "editionSize": 500,
    "isPreorder": true,
    "preorderShipWindow": "Dispatches next week",
    "tagline": "Embossed bottle-green metal made for late-night tables.",
    "fabric": "Glossy embossed metal case, removable flint insert",
    "craft": "Embossed Bottle-Label Print",
    "color": "Bottle Green & Amber",
    "colorHex": "#143D1F",
    "images": [
      "/images/products/jager-bomb-flip-top-lighter-1.jpg",
      "/images/products/jager-bomb-flip-top-lighter-2.jpg",
      "/images/products/jager-bomb-flip-top-lighter-3.jpg",
      "/images/products/jager-bomb-flip-top-lighter-4.jpg"
    ],
    "description": "Feel the shine on this one—deep emerald bottle-green metal with raised oak leaves and that unmistakable stag-and-56-botanicals label right up front. Turn it over for the clean bottle-back medallion and \"It's What's For Dinner\" badge, with embossed gothic script down the hinge. Made for late-night tables and bar-top flexes. Classic flip-top, arrives in a gift box.",
    "craftsmanshipDetails": [
      "Deep glossy bottle-green metal case with embossed oak-leaf border",
      "Front, back and hinge side detailed: classic stag label, back medallion and embossed side script",
      "Windproof flip-top flint-wheel insert with 5-barrel metal hinge",
      "Refillable liquid-fuel insert; arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  },
  {
    "price": 499,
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
      "Refill only with standard liquid lighter fluid (petrol/naphtha)—do not use butane gas",
      "Replace flint and wick as needed for a crisp spark and steady flame",
      "Never leave a lit flame unattended; close the flip-top lid to put it out",
      "Keep away from heat, direct sunlight and flammable materials",
      "Keep out of reach of children. Sold only to adults aged 18+"
    ],
    "id": "ck-14",
    "slug": "great-white-flip-top-lighter",
    "title": "The Great White Lighter",
    "subtitle": "Apex Series • Flip-Top Flint",
    "editionNumber": "07/07",
    "editionSize": 500,
    "isPreorder": true,
    "preorderShipWindow": "Dispatches next week",
    "tagline": "Flick the lid. Watch the jaws snap open.",
    "fabric": "Brushed chrome metal case, removable flint insert",
    "craft": "Wrap-Around Enamel Print",
    "color": "Brushed Chrome & Crimson",
    "colorHex": "#C81D25",
    "images": [
      "/images/products/great-white-flip-top-lighter-1.jpg",
      "/images/products/great-white-flip-top-lighter-2.jpg",
      "/images/products/great-white-flip-top-lighter-3.jpg"
    ],
    "description": "Watch your fingers with this one—razor-sharp white teeth and a blood-red mouth wrap clean around a brushed-chrome case, black gill slits and all. Flick the lid back and the shark's jaws snap wide open around the flame. Clean steel, serious bite. Classic flip-top, comes boxed and ready to gift.",
    "craftsmanshipDetails": [
      "Wrap-around shark jaw graphic across front, side edge and back",
      "Interactive split-jaw design that opens wide when you flip the lid",
      "Brushed-chrome metal body with windproof flint-wheel insert and metal hinge",
      "Refillable liquid-fuel insert; arrives in a gift-ready box"
    ],
    "isBestseller": false,
    "isNewArrival": true
  }
];
