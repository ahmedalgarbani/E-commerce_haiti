/** Shapes the API answers with. Dates arrive as ISO strings. */

export interface Currency {
  code: string;
  symbol: string;
  decimals: number;
}

export type OrderType = 'delivery' | 'pickup' | 'dine_in';
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'out_for_delivery' | 'completed' | 'cancelled' | 'abandoned';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';
export type Course = 'main' | 'side' | 'dessert' | 'drink';

export interface DayHours {
  isClosed: boolean;
  open: string;
  close: string;
}

export interface Settings {
  general: { name: string; tagline: string; about: string; logo: string | null; currency: Currency; timeZone: string };
  contact: {
    whatsapp: string;
    phone: string;
    email: string;
    countryCode: string;
    country: string;
    city: string;
    address: string;
    mapUrl: string;
    instagram: string;
    facebook: string;
    tiktok: string;
    snapchat: string;
    x: string;
  };
  hours: { days: DayHours[]; note: string };
  ordering: {
    isAccepting: boolean;
    pausedMessage: string;
    acceptWhenClosed: boolean;
    allowDelivery: boolean;
    allowPickup: boolean;
    allowDineIn: boolean;
    allowScheduling: boolean;
    allowCustomDish: boolean;
    minOrder: number;
    abandonAfterHours: number;
    messageIntro: string;
    paymentNote: string;
  };
  appearance: {
    primary: string;
    secondary: string;
    accent: string;
    support: string;
    wall: 'plaster' | 'stone' | 'snow';
    defaultTheme: 'system' | 'light' | 'dark';
  };
  home: {
    title: string;
    subtitle: string;
    showOffers: boolean;
    showPopular: boolean;
    showPlanner: boolean;
    showEvents: boolean;
    showReviews: boolean;
    announcement: string;
    announcementLink: string;
  };
  seo: { title: string; description: string; keywords: string[]; image: string | null; googleVerification: string; isIndexable: boolean };
  reviews: { isEnabled: boolean; autoPublish: boolean };
}

export interface Zone {
  id: string;
  name: string;
  fee: number;
  minOrder: number;
  etaMinutes: number;
  isActive: boolean;
  sortOrder: number;
}

export interface Storefront extends Settings {
  zones: Zone[];
  openState: { isOpen: boolean; changesAt: { weekday: number; time: string } | null };
}

export interface Choice {
  id: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
  isAvailable: boolean;
}

export interface OptionGroup {
  id: string;
  name: string;
  type: 'single' | 'multiple';
  isRequired: boolean;
  choices: Choice[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  summary: string;
  price: number;
  finalPrice: number;
  offer: { title: string; kind: 'percent' | 'amount' | 'free_delivery'; value: number; endsAt: string | null } | null;
  images: string[];
  prepMinutes: number | null;
  leadHours: number;
  serves: number;
  spiceLevel: number;
  isOrderable: boolean;
  remaining: number | null;
  rating: { average: number; count: number } | null;
  optionGroups: OptionGroup[];
}

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  course: Course;
  image: string | null;
  isHighlighted: boolean;
  products: MenuItem[];
}

export interface Menu {
  categories: MenuCategory[];
  popularIds: string[];
}

export interface ProductPage extends MenuItem {
  description: string;
  ingredients: string[];
  updatedAt: string;
  category: { id: string; name: string; slug: string; course: Course };
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  image: string | null;
  kind: 'percent' | 'amount' | 'free_delivery';
  value: number;
  scope: 'order' | 'categories' | 'products';
  targetIds: string[];
  minSubtotal: number;
  code: string | null;
  endsAt: string | null;
  weekdays: number[];
  isRunningToday: boolean;
}

export interface RestaurantEvent {
  id: string;
  title: string;
  slug: string;
  summary: string;
  image: string | null;
  startsAt: string;
  endsAt: string | null;
  location: string;
  pricePerGuest: number | null;
  capacity: number | null;
  seatsLeft: number | null;
  bookingEnabled: boolean;
  hasEnded: boolean;
}

export interface EventPage extends RestaurantEvent {
  description: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  reply: string;
  isVerified: boolean;
  createdAt: string;
  author: string;
}

export interface ReviewHighlight extends Review {
  productName: string;
  productSlug: string;
  productImages: string[];
}

export interface ChosenOption {
  group: string;
  choice: string;
  priceDelta: number;
}

export interface CustomDish {
  ingredients: string[];
  details: string;
  servings: number;
  budget: number | null;
  image: string | null;
}

/** One line of a basket as the API expects it. */
export type BasketItem =
  | { kind: 'product'; productId: string; quantity: number; choiceIds: string[]; note: string }
  | ({ kind: 'custom'; title: string; quantity: number } & CustomDish);

export interface QuotedLine {
  name: string;
  image: string | null;
  unitPrice: number | null;
  options: ChosenOption[];
  discount: number;
  offerTitle: string | null;
  problem: string | null;
}

export interface Quote {
  lines: QuotedLine[];
  subtotal: number;
  itemDiscount: number;
  orderDiscount: number;
  deliveryFee: number;
  deliveryDiscount: number;
  total: number;
  hasUnpricedItems: boolean;
  appliedOffers: { id: string; title: string; amount: number }[];
  coupon: { code: string; isApplied: boolean; message: string | null } | null;
  leadHours: number;
}

export interface Receipt {
  number: number;
  token: string;
  total: number;
  whatsappUrl: string | null;
}

export interface TrackedItem {
  id: string;
  kind: 'product' | 'custom';
  productId: string | null;
  name: string;
  image: string | null;
  unitPrice: number | null;
  quantity: number;
  discount: number;
  options: ChosenOption[];
  custom: CustomDish | null;
  note: string;
}

export interface TrackedOrder {
  number: number;
  token: string;
  status: OrderStatus;
  statusLabel: string;
  type: OrderType;
  typeLabel: string;
  customerName: string;
  zoneName: string | null;
  addressDetails: string;
  tableNumber: string | null;
  scheduledFor: string | null;
  createdAt: string;
  note: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  adjustment: number;
  total: number;
  hasUnpricedItems: boolean;
  paymentStatus: PaymentStatus;
  items: TrackedItem[];
  history: { status: OrderStatus; at: string }[];
  whatsappUrl: string | null;
}

export interface Account {
  id: string;
  kind: 'staff' | 'customer';
  name: string;
  email: string | null;
  phone: string | null;
  role: string | null;
  isOwner: boolean;
  permissions: string[];
}
