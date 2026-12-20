/**
 * Demo seed data for the local adapter.
 *
 * This is the sample catalogue carried over from the original storefront.
 * Prices, stock, farms and batches are ILLUSTRATIVE. In HTTP mode none of this
 * file is used: the backend is the source of truth.
 */
import type { Category, Farm, HarvestCalendarEntry, Recipe } from '@/api/types';

export const unsplash = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80`;

export interface SeedProduct {
  id: number;
  slug: string;
  name: string;
  /** Hindi name shown beside the English one. */
  localName: string;
  /** Transliterations and local words people search with ("tamatar"). */
  searchTerms: string[];
  category: string;
  badge: string;
  image: string;
  imageAlt: string;
  description: string;
  origin: string;
  storage: string;
  featured: boolean;
  defaultVariant: string;
  /** Reference MRP for the default pack; other packs scale proportionally. */
  defaultMrp: number;
  stock: number;
  variants: [label: string, price: number][];
}

export const categories: Category[] = [
  {
    slug: 'vegetables',
    name: 'Vegetables',
    description: 'Everyday staples for curries, sabzis and salads.',
    image: unsplash('photo-1540420773420-3366772f4999'),
  },
  {
    slug: 'fruits',
    name: 'Fruits',
    description: 'Seasonal fruit for breakfast bowls and lunchboxes.',
    image: unsplash('photo-1610832958506-aa56368176cf'),
  },
  {
    slug: 'leafy-greens',
    name: 'Leafy greens',
    description: 'Tender greens, picked and bunched for the kitchen.',
    image: unsplash('photo-1576045057995-568f588f82fb'),
  },
  {
    slug: 'farm-picks',
    name: 'Farm picks',
    description: 'Smaller harvests from our own fields.',
    image: unsplash('photo-1597362925123-77861d3fbac7'),
  },
];

export const seedProducts: SeedProduct[] = [
  {
    id: 1,
    slug: 'desi-tomatoes',
    name: 'Desi Tomatoes',
    localName: 'टमाटर',
    searchTerms: ['tamatar', 'tamatar desi'],
    category: 'vegetables',
    badge: 'Farm favourite',
    image: unsplash('photo-1546094096-0df4bcaaa337'),
    imageAlt: 'Ripe red desi tomatoes',
    description: 'Fresh tomatoes for everyday cooking, salads and sauces.',
    origin: 'Jabalpur district',
    storage: 'Store in a cool, dry place.',
    featured: true,
    defaultVariant: '500 g',
    defaultMrp: 40,
    stock: 40,
    variants: [
      ['250 g', 18],
      ['500 g', 32],
      ['1 kg', 60],
    ],
  },
  {
    id: 2,
    slug: 'fresh-potatoes',
    name: 'Fresh Potatoes',
    localName: 'आलू',
    searchTerms: ['aloo', 'alu'],
    category: 'vegetables',
    badge: 'Everyday essential',
    image: unsplash('photo-1518977676601-b53f82aba655'),
    imageAlt: 'A pile of fresh potatoes',
    description: 'A versatile kitchen staple for curries, snacks and sides.',
    origin: 'Jabalpur district',
    storage: 'Keep in a cool, dark place.',
    featured: true,
    defaultVariant: '1 kg',
    defaultMrp: 42,
    stock: 50,
    variants: [
      ['500 g', 20],
      ['1 kg', 35],
      ['2 kg', 68],
    ],
  },
  {
    id: 3,
    slug: 'red-onions',
    name: 'Red Onions',
    localName: 'प्याज़',
    searchTerms: ['pyaz', 'pyaaz', 'kanda', 'प्याज'],
    category: 'vegetables',
    badge: 'Kitchen staple',
    image: unsplash('photo-1508747703725-719777637510'),
    imageAlt: 'Red onions with papery skins',
    description: 'A daily essential for flavourful home-cooked meals.',
    origin: 'Madhya Pradesh',
    storage: 'Store in a dry, ventilated area.',
    featured: true,
    defaultVariant: '1 kg',
    defaultMrp: 50,
    stock: 35,
    variants: [
      ['500 g', 23],
      ['1 kg', 42],
      ['2 kg', 82],
    ],
  },
  {
    id: 4,
    slug: 'tender-spinach',
    name: 'Tender Spinach',
    localName: 'पालक',
    searchTerms: ['palak'],
    category: 'leafy-greens',
    badge: 'Picked with care',
    image: unsplash('photo-1576045057995-568f588f82fb'),
    imageAlt: 'Bunch of fresh spinach leaves',
    description: 'Tender leafy greens for dals, stir-fries and smoothies.',
    origin: 'FARMORA greens plot',
    storage: 'Refrigerate and use promptly.',
    featured: true,
    defaultVariant: '1 bunch',
    defaultMrp: 30,
    stock: 24,
    variants: [
      ['1 bunch', 25],
      ['2 bunches', 48],
    ],
  },
  {
    id: 5,
    slug: 'fresh-carrots',
    name: 'Fresh Carrots',
    localName: 'गाजर',
    searchTerms: ['gajar'],
    category: 'vegetables',
    badge: 'Seasonal pick',
    image: unsplash('photo-1445282768818-728615cc910a'),
    imageAlt: 'Orange carrots with green tops',
    description: 'Crunchy carrots for salads, juices and everyday cooking.',
    origin: 'Madhya Pradesh',
    storage: 'Refrigerate in a produce bag.',
    featured: false,
    defaultVariant: '500 g',
    defaultMrp: 55,
    stock: 32,
    variants: [
      ['250 g', 24],
      ['500 g', 45],
      ['1 kg', 86],
    ],
  },
  {
    id: 6,
    slug: 'crisp-cucumbers',
    name: 'Crisp Cucumbers',
    localName: 'खीरा',
    searchTerms: ['kheera', 'khira'],
    category: 'vegetables',
    badge: 'Fresh pick',
    image: unsplash('photo-1604977042946-1eecc30f269e'),
    imageAlt: 'Green cucumbers',
    description: 'Cool, crisp cucumbers for salads and refreshing snacks.',
    origin: 'FARMORA field',
    storage: 'Refrigerate and keep dry.',
    featured: false,
    defaultVariant: '500 g',
    defaultMrp: 36,
    stock: 28,
    variants: [
      ['250 g', 16],
      ['500 g', 29],
      ['1 kg', 56],
    ],
  },
  {
    id: 7,
    slug: 'robusta-bananas',
    name: 'Robusta Bananas',
    localName: 'केला',
    searchTerms: ['kela'],
    category: 'fruits',
    badge: 'Naturally sweet',
    image: unsplash('photo-1571771894821-ce9b6c11b08e'),
    imageAlt: 'A hand of yellow bananas',
    description: 'A convenient fruit snack for the whole family.',
    origin: 'Madhya Pradesh',
    storage: 'Ripen at room temperature.',
    featured: false,
    defaultVariant: '6 pcs',
    defaultMrp: 42,
    stock: 45,
    variants: [
      ['6 pcs', 35],
      ['12 pcs', 68],
    ],
  },
  {
    id: 8,
    slug: 'red-apples',
    name: 'Red Apples',
    localName: 'सेब',
    searchTerms: ['seb'],
    category: 'fruits',
    badge: 'Customer pick',
    image: unsplash('photo-1560806887-1e4cd0b6cbd6'),
    imageAlt: 'Shiny red apples',
    description: 'Crisp apples for lunchboxes, snacks and desserts.',
    origin: 'Sample orchard',
    storage: 'Refrigerate for longer freshness.',
    featured: false,
    defaultVariant: '4 pcs',
    defaultMrp: 145,
    stock: 25,
    variants: [
      ['2 pcs', 62],
      ['4 pcs', 120],
      ['1 kg', 245],
    ],
  },
  {
    id: 9,
    slug: 'sweet-oranges',
    name: 'Sweet Oranges',
    localName: 'संतरा',
    searchTerms: ['santra', 'santara'],
    category: 'fruits',
    badge: 'Citrus favourite',
    image: unsplash('photo-1547514701-42782101795e'),
    imageAlt: 'Whole and halved oranges',
    description: 'Juicy oranges for a fresh fruit bowl or morning juice.',
    origin: 'Madhya Pradesh',
    storage: 'Keep cool and dry.',
    featured: false,
    defaultVariant: '1 kg',
    defaultMrp: 105,
    stock: 26,
    variants: [
      ['500 g', 45],
      ['1 kg', 85],
      ['2 kg', 165],
    ],
  },
  {
    id: 10,
    slug: 'fresh-coriander',
    name: 'Fresh Coriander',
    localName: 'हरा धनिया',
    searchTerms: ['dhaniya', 'dhania', 'धनिया'],
    category: 'leafy-greens',
    badge: 'Kitchen staple',
    image: unsplash('photo-1601493700631-2b16ec4b4716'),
    imageAlt: 'Bunch of fresh coriander',
    description: 'Fragrant coriander to finish curries, chutneys and salads.',
    origin: 'FARMORA greens plot',
    storage: 'Wrap loosely and refrigerate.',
    featured: false,
    defaultVariant: '1 bunch',
    defaultMrp: 20,
    stock: 20,
    variants: [
      ['1 bunch', 15],
      ['2 bunches', 28],
    ],
  },
  {
    id: 11,
    slug: 'farm-brinjal',
    name: 'Farm Brinjal',
    localName: 'बैंगन',
    searchTerms: ['baingan', 'baigan', 'bhata'],
    category: 'farm-picks',
    badge: 'Farm pick',
    image: unsplash('photo-1659261200824-35d08e1e1e95'),
    imageAlt: 'Glossy purple brinjals',
    description: 'Seasonal brinjal for bharta, curries and roasting.',
    origin: 'FARMORA field',
    storage: 'Refrigerate and use within a few days.',
    featured: false,
    defaultVariant: '500 g',
    defaultMrp: 46,
    stock: 18,
    variants: [
      ['500 g', 38],
      ['1 kg', 72],
    ],
  },
  {
    id: 12,
    slug: 'cauliflower',
    name: 'Cauliflower',
    localName: 'फूलगोभी',
    searchTerms: ['gobhi', 'gobi', 'phool gobhi', 'गोभी'],
    category: 'vegetables',
    badge: 'Seasonal pick',
    image: unsplash('photo-1568584711075-3d021a7c3ca3'),
    imageAlt: 'A whole white cauliflower',
    description: 'A versatile vegetable for sabzi, parathas and roasting.',
    origin: 'Madhya Pradesh',
    storage: 'Refrigerate in a breathable bag.',
    featured: false,
    defaultVariant: '1 pc',
    defaultMrp: 55,
    stock: 16,
    variants: [
      ['1 pc', 45],
      ['2 pcs', 86],
    ],
  },
  {
    id: 13,
    slug: 'green-chillies',
    name: 'Green Chillies',
    localName: 'हरी मिर्च',
    searchTerms: ['mirchi', 'mirch', 'मिर्च'],
    category: 'farm-picks',
    badge: 'A little spice',
    image: unsplash('photo-1588252303782-cb80119abd6d'),
    imageAlt: 'Fresh green chillies',
    description: 'Fresh green chillies to add a lively kick to your cooking.',
    origin: 'FARMORA field',
    storage: 'Refrigerate and keep dry.',
    featured: false,
    defaultVariant: '100 g',
    defaultMrp: 25,
    stock: 14,
    variants: [
      ['100 g', 20],
      ['250 g', 45],
    ],
  },
  {
    id: 14,
    slug: 'pomegranate',
    name: 'Pomegranate',
    localName: 'अनार',
    searchTerms: ['anar'],
    category: 'fruits',
    badge: 'Fruit favourite',
    image: unsplash('photo-1541344999736-83eca272f6fc'),
    imageAlt: 'Pomegranates with ruby-red arils',
    description: 'Ruby-red pomegranate arils for snacks, salads and juices.',
    origin: 'Madhya Pradesh',
    storage: 'Keep cool and dry.',
    featured: false,
    defaultVariant: '2 pcs',
    defaultMrp: 135,
    stock: 0,
    variants: [
      ['2 pcs', 110],
      ['4 pcs', 210],
    ],
  },
];

export const farms: Farm[] = [
  {
    slug: 'panagar',
    name: 'Panagar Fields',
    area: 'Panagar, Jabalpur district',
    crops: ['Leafy greens', 'Cucumbers', 'Seasonal vegetables'],
    image: unsplash('photo-1500382017468-9049fed747ef'),
    description: 'A sample Ambika Farm profile showing the growing-place story and crop range.',
    verified: false,
  },
  {
    slug: 'sihora',
    name: 'Sihora Harvest Plot',
    area: 'Sihora, Jabalpur district',
    crops: ['Tomatoes', 'Brinjal', 'Chillies'],
    image: unsplash('photo-1592982537447-6f2a6a0c8e3f'),
    description: 'An illustrative profile for crop stories and harvest information.',
    verified: false,
  },
  {
    slug: 'greens',
    name: 'Greenhouse Greens',
    area: 'Jabalpur region',
    crops: ['Spinach', 'Coriander', 'Leafy greens'],
    image: unsplash('photo-1585320806297-9794b3e4eeae'),
    description: 'An example protected growing space for leafy greens and regular harvest windows.',
    verified: false,
  },
];

/** Which sample farm illustrates which product (none of these links are verified). */
export const productFarm: Record<number, string> = {
  1: 'sihora',
  4: 'greens',
  6: 'panagar',
  10: 'greens',
  11: 'sihora',
  13: 'sihora',
};

export const harvestCalendar: HarvestCalendarEntry[] = [
  { month: 'December', crops: 'Leafy greens · Citrus · Root vegetables' },
  { month: 'January', crops: 'Carrots · Cauliflower · Seasonal fruits' },
  { month: 'February', crops: 'Greens · Cucumbers · Early summer crops' },
];

export const recipes: Recipe[] = [
  {
    slug: 'everyday-crunch-salad',
    name: 'Everyday crunch salad',
    minutes: 15,
    difficulty: 'Easy',
    image: unsplash('photo-1512621776951-a57141f2eefd'),
    description: 'A bright fresh salad with tomato, cucumber, coriander and apple.',
    ingredients: [{ productId: 1 }, { productId: 6 }, { productId: 10 }, { productId: 8 }],
    steps: [
      'Wash and dice the tomatoes, cucumber and apple into even pieces.',
      'Finely chop a handful of coriander.',
      'Toss everything with lemon juice, salt and a pinch of roasted cumin.',
      'Serve straight away while it is crisp.',
    ],
  },
  {
    slug: 'garden-vegetable-soup',
    name: 'Garden vegetable soup',
    minutes: 30,
    difficulty: 'Easy',
    image: unsplash('photo-1547592180-85f173990554'),
    description: 'A comforting seasonal bowl built around everyday vegetables.',
    ingredients: [{ productId: 5 }, { productId: 2 }, { productId: 3 }, { productId: 4 }],
    steps: [
      'Sauté chopped onion until soft and golden.',
      'Add diced carrot and potato with enough water to cover; simmer for 15 minutes.',
      'Stir in washed spinach for the last two minutes.',
      'Blend to your liking and season with salt and pepper.',
    ],
  },
  {
    slug: 'seasonal-fruit-bowl',
    name: 'Seasonal fruit bowl',
    minutes: 10,
    difficulty: 'Easy',
    image: unsplash('photo-1490474418585-ba9bad8fd0ea'),
    description: 'A colourful fruit mix for breakfast or an afternoon snack.',
    ingredients: [{ productId: 7 }, { productId: 8 }, { productId: 9 }, { productId: 14 }],
    steps: [
      'Slice the banana and apple; segment the orange.',
      'Add pomegranate arils if in season.',
      'Finish with a squeeze of lime and serve chilled.',
    ],
  },
];

export const bundles: {
  slug: string;
  name: string;
  description: string;
  image: string;
  price: number;
  productIds: number[];
}[] = [
  {
    slug: 'family-vegetable-box',
    name: 'Family vegetable box',
    price: 249,
    description: 'Cooking essentials for the week.',
    productIds: [1, 2, 3, 4, 5],
    image: unsplash('photo-1540420773420-3366772f4999'),
  },
  {
    slug: 'fruit-bowl-favourites',
    name: 'Fruit bowl favourites',
    price: 299,
    description: 'A colourful selection for snacks and breakfast.',
    productIds: [7, 8, 9, 14],
    image: unsplash('photo-1610832958506-aa56368176cf'),
  },
  {
    slug: 'salad-starter-kit',
    name: 'Salad starter kit',
    price: 179,
    description: 'Fresh produce for crisp salads at home.',
    productIds: [1, 4, 6, 10],
    image: unsplash('photo-1512621776951-a57141f2eefd'),
  },
];

/* ---------- Commercial rules (demo values, confirm before launch) ---------- */

export const pricingRules = {
  freeDeliveryThreshold: 499,
  deliveryFee: 29,
  handlingFee: 5,
};

export interface CouponRule {
  code: string;
  type: 'PERCENT' | 'FLAT';
  value: number;
  minSubtotal: number;
  maxDiscount: number | null;
  validUntil: string; // ISO date, inclusive
  description: string;
}

export const couponRules: CouponRule[] = [
  {
    code: 'FARM10',
    type: 'PERCENT',
    value: 10,
    minSubtotal: 299,
    maxDiscount: 100,
    validUntil: '2027-12-31',
    description: '10% off up to ₹100 on orders above ₹299',
  },
  {
    code: 'FRESH50',
    type: 'FLAT',
    value: 50,
    minSubtotal: 399,
    maxDiscount: null,
    validUntil: '2027-12-31',
    description: '₹50 off orders above ₹399',
  },
];

export interface DeliveryZone {
  name: string;
  pinPrefixes: string[];
  sameDay: boolean;
  minimumOrder: number;
}

/** Demo zones only. The real list comes from the backend's delivery-zone admin. */
export const deliveryZones: DeliveryZone[] = [
  { name: 'Jabalpur city (demo zone)', pinPrefixes: ['4820'], sameDay: true, minimumOrder: 99 },
  {
    name: 'Jabalpur district (demo zone)',
    pinPrefixes: ['4831', '4832', '4833'],
    sameDay: false,
    minimumOrder: 199,
  },
];

export const slotWindows = [
  { key: '07-10', label: '7 AM – 10 AM', startHour: 7, endHour: 10 },
  { key: '10-13', label: '10 AM – 1 PM', startHour: 10, endHour: 13 },
  { key: '13-16', label: '1 PM – 4 PM', startHour: 13, endHour: 16 },
  { key: '16-19', label: '4 PM – 7 PM', startHour: 16, endHour: 19 },
];

export const deliveryRules = {
  slotCapacity: 12,
  /** A same-day slot must start at least this many hours after the order. */
  sameDayLeadHours: 3,
  daysAhead: 6,
  timeZone: 'Asia/Kolkata',
};
