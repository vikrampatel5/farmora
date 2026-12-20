/**
 * Static storytelling content for the storefront: farm stories, the daily
 * "picked today" list and the seasonal calendar.
 *
 * SAMPLE CONTENT. Photos are placeholders and harvest times are illustrative
 * until Ambika Farm supplies its own. Seasons are typical for the Jabalpur
 * region, not a statement of what the farm is growing this week.
 */
import { unsplash } from './seed';

export interface FarmStory {
  id: string;
  title: { en: string; hi: string };
  caption: { en: string; hi: string };
  image: string;
  /** Optional short video; shown instead of the photo when present. */
  video?: string;
}

export const farmStories: FarmStory[] = [
  {
    id: 'sunrise',
    title: { en: 'Sunrise harvest', hi: 'सुबह की तुड़ाई' },
    caption: {
      en: 'Picking starts at first light, while the leaves are cool and crisp.',
      hi: 'तुड़ाई सुबह की पहली रोशनी में शुरू होती है, जब पत्ते ठंडे और ताज़े होते हैं।',
    },
    image: unsplash('photo-1500382017468-9049fed747ef'),
  },
  {
    id: 'greens',
    title: { en: 'Winter greens', hi: 'सर्दी की हरी सब्ज़ियाँ' },
    caption: {
      en: 'December to February is the best time for palak, methi and dhaniya.',
      hi: 'दिसंबर से फ़रवरी पालक, मेथी और धनिया का सबसे अच्छा समय है।',
    },
    image: unsplash('photo-1576045057995-568f588f82fb'),
  },
  {
    id: 'sorting',
    title: { en: 'Washed and sorted', hi: 'धुली और छँटी हुई' },
    caption: {
      en: 'Every crate is sorted by hand before it is packed.',
      hi: 'पैक करने से पहले हर टोकरी हाथ से छाँटी जाती है।',
    },
    image: unsplash('photo-1540420773420-3366772f4999'),
  },
  {
    id: 'packing',
    title: { en: 'Packed for you', hi: 'आपके लिए पैक' },
    caption: {
      en: 'Your basket is packed the same morning it leaves for your door.',
      hi: 'आपकी बास्केट उसी सुबह पैक होती है जिस सुबह वह आपके घर निकलती है।',
    },
    image: unsplash('photo-1542838132-92c53300491e'),
  },
  {
    id: 'fields',
    title: { en: 'Our fields', hi: 'हमारे खेत' },
    caption: {
      en: 'Ambika Farm grows in the Jabalpur region of Madhya Pradesh.',
      hi: 'अंबिका फ़ार्म मध्य प्रदेश के जबलपुर क्षेत्र में खेती करता है।',
    },
    image: unsplash('photo-1592982537447-6f2a6a0c8e3f'),
  },
];

/** Sample "picked this morning" list: product id and harvest time (IST, 24h). */
export const pickedToday: { productId: number; time: string }[] = [
  { productId: 4, time: '06:10' },
  { productId: 10, time: '06:25' },
  { productId: 1, time: '06:40' },
  { productId: 12, time: '07:05' },
  { productId: 5, time: '07:20' },
  { productId: 6, time: '07:35' },
];

export interface SeasonMonth {
  /** 1–12 */
  month: number;
  crops: { en: string; hi: string; productId?: number }[];
}

const c = (en: string, hi: string, productId?: number) => ({ en, hi, productId });

/** Typical seasons around Jabalpur. */
export const seasonCalendar: SeasonMonth[] = [
  {
    month: 1,
    crops: [
      c('Peas', 'मटर'),
      c('Cauliflower', 'फूलगोभी', 12),
      c('Carrots', 'गाजर', 5),
      c('Spinach', 'पालक', 4),
      c('Methi', 'मेथी'),
      c('Radish', 'मूली'),
      c('Guava', 'अमरूद'),
    ],
  },
  {
    month: 2,
    crops: [
      c('Peas', 'मटर'),
      c('Carrots', 'गाजर', 5),
      c('Tomatoes', 'टमाटर', 1),
      c('Spinach', 'पालक', 4),
      c('Coriander', 'धनिया', 10),
      c('Potatoes', 'आलू', 2),
    ],
  },
  {
    month: 3,
    crops: [
      c('Potatoes', 'आलू', 2),
      c('Tomatoes', 'टमाटर', 1),
      c('Onions', 'प्याज़', 3),
      c('Cucumbers', 'खीरा', 6),
      c('Coriander', 'धनिया', 10),
    ],
  },
  {
    month: 4,
    crops: [
      c('Onions', 'प्याज़', 3),
      c('Cucumbers', 'खीरा', 6),
      c('Bottle gourd', 'लौकी'),
      c('Watermelon', 'तरबूज़'),
      c('Muskmelon', 'ख़रबूज़ा'),
    ],
  },
  {
    month: 5,
    crops: [
      c('Mangoes', 'आम'),
      c('Watermelon', 'तरबूज़'),
      c('Muskmelon', 'ख़रबूज़ा'),
      c('Bottle gourd', 'लौकी'),
      c('Bhindi', 'भिंडी'),
    ],
  },
  {
    month: 6,
    crops: [c('Mangoes', 'आम'), c('Bhindi', 'भिंडी'), c('Bottle gourd', 'लौकी'), c('Bitter gourd', 'करेला')],
  },
  {
    month: 7,
    crops: [
      c('Bhindi', 'भिंडी'),
      c('Brinjal', 'बैंगन', 11),
      c('Ridge gourd', 'तुरई'),
      c('Green chillies', 'हरी मिर्च', 13),
    ],
  },
  {
    month: 8,
    crops: [c('Brinjal', 'बैंगन', 11), c('Bhindi', 'भिंडी'), c('Cucumbers', 'खीरा', 6), c('Sweet corn', 'भुट्टा')],
  },
  {
    month: 9,
    crops: [
      c('Sweet corn', 'भुट्टा'),
      c('Brinjal', 'बैंगन', 11),
      c('Beans', 'बीन्स'),
      c('Green chillies', 'हरी मिर्च', 13),
    ],
  },
  {
    month: 10,
    crops: [
      c('Brinjal', 'बैंगन', 11),
      c('Tomatoes', 'टमाटर', 1),
      c('Beans', 'बीन्स'),
      c('Radish', 'मूली'),
      c('Spinach', 'पालक', 4),
    ],
  },
  {
    month: 11,
    crops: [
      c('Spinach', 'पालक', 4),
      c('Methi', 'मेथी'),
      c('Radish', 'मूली'),
      c('Cauliflower', 'फूलगोभी', 12),
      c('Peas', 'मटर'),
    ],
  },
  {
    month: 12,
    crops: [
      c('Peas', 'मटर'),
      c('Carrots', 'गाजर', 5),
      c('Cauliflower', 'फूलगोभी', 12),
      c('Spinach', 'पालक', 4),
      c('Methi', 'मेथी'),
      c('Guava', 'अमरूद'),
    ],
  },
];
