/** Shapes of the staff side of the API. Dates arrive as ISO strings. */
import type { ChosenOption, Course, CustomDish, OptionGroup, OrderStatus, OrderType, PaymentStatus } from '@/lib/api/types';

export type Permission =
  | 'dashboard.view'
  | 'movements.view'
  | 'customers.view'
  | 'orders.view'
  | 'orders.manage'
  | 'orders.pricing'
  | 'catalog.manage'
  | 'stock.manage'
  | 'offers.manage'
  | 'events.manage'
  | 'reviews.manage'
  | 'team.manage'
  | 'settings.manage';

export interface Page<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Pulse {
  newest: { id: string; number: number; customerName: string } | null;
  pending: number;
  unpriced: number;
  reviews: number;
  bookings: number;
}

// ---- orders

/** The money side of an order. */
export interface Bill {
  subtotal: number;
  itemDiscount: number;
  orderDiscount: number;
  deliveryFee: number;
  deliveryDiscount: number;
  /** Agreed by hand: below zero is a discount, above it an extra. */
  adjustment: number;
  total: number;
  hasUnpricedItems: boolean;
  appliedOffers: { id: string; title: string; amount: number }[];
}

export interface OrderBase extends Bill {
  id: string;
  number: number;
  trackingToken: string;
  type: OrderType;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  zoneName: string | null;
  addressDetails: string;
  landmark: string;
  latitude: number | null;
  longitude: number | null;
  tableNumber: string | null;
  scheduledFor: string | null;
  note: string;
  adjustmentNote: string;
  couponCode: string | null;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paidAmount: number;
  whatsappOpenedAt: string | null;
  createdAt: string;
  nextStatuses: OrderStatus[];
  previousStatus: OrderStatus | null;
  /** Opens a chat that already says what the order's status calls for. */
  customerWhatsappUrl: string;
}

export interface OrderRow extends OrderBase {
  items: { id: string; name: string; quantity: number; kind: 'product' | 'custom'; note: string }[];
}

export interface OrderItem {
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

export interface OrderMovement {
  id: string;
  type: 'status' | 'whatsapp' | 'payment' | 'pricing' | 'note';
  fromStatus: OrderStatus | null;
  toStatus: OrderStatus | null;
  summary: string;
  note: string;
  actorKind: 'system' | 'customer' | 'staff';
  actorName: string;
  createdAt: string;
}

export interface OrderDetail extends OrderBase {
  items: OrderItem[];
  movements: OrderMovement[];
}

export interface CustomRequest extends OrderItem {
  custom: CustomDish;
  order: Pick<OrderBase, 'id' | 'number' | 'status' | 'customerName' | 'customerPhone' | 'scheduledFor' | 'createdAt'>;
}

// ---- menu

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  course: Course;
  image: string | null;
  isHighlighted: boolean;
  isPublished: boolean;
  sortOrder: number;
  productCount: number;
}

export interface AdminProduct {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  summary: string;
  description: string;
  price: number;
  images: string[];
  ingredients: string[];
  prepMinutes: number | null;
  leadHours: number;
  serves: number;
  spiceLevel: number;
  isPublished: boolean;
  isFeatured: boolean;
  availability: 'available' | 'sold_out';
  trackStock: boolean;
  stockQty: number;
  lowStockAt: number;
  ratingAvg: number;
  ratingCount: number;
  sortOrder: number;
}

export type ProductRow = AdminProduct & { categoryName: string };
export type ProductDetail = AdminProduct & { optionGroups: OptionGroup[] };

export interface ProductName {
  id: string;
  name: string;
  trackStock: boolean;
  stockQty: number;
  categoryId: string;
}

// ---- marketing

export type OfferState = 'paused' | 'scheduled' | 'running' | 'off_day' | 'used_up' | 'ended';

export interface AdminOffer {
  id: string;
  title: string;
  description: string;
  image: string | null;
  kind: 'percent' | 'amount' | 'free_delivery';
  value: number;
  scope: 'order' | 'categories' | 'products';
  targetIds: string[];
  minSubtotal: number;
  maxDiscount: number | null;
  code: string | null;
  startsAt: string;
  endsAt: string | null;
  weekdays: number[];
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  showOnHome: boolean;
  state: OfferState;
}

export interface AdminEvent {
  id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  image: string | null;
  startsAt: string;
  endsAt: string | null;
  location: string;
  capacity: number | null;
  pricePerGuest: number | null;
  bookingEnabled: boolean;
  isPublished: boolean;
  seatsTaken: number;
  pendingBookings: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'attended' | 'cancelled';

export interface Booking {
  id: string;
  number: number;
  customerName: string;
  customerPhone: string;
  guests: number;
  note: string;
  status: BookingStatus;
  /** Opens a chat with the guest, already saying what the booking's status calls for. */
  guestWhatsappUrl: string;
  createdAt: string;
}

export interface AdminReview {
  id: string;
  rating: number;
  comment: string;
  reply: string;
  isVerified: boolean;
  createdAt: string;
  author: string;
  status: 'pending' | 'published' | 'hidden';
  productName: string;
  contact: string | null;
  email: string | null;
}

// ---- movements

export type ProductMovementType =
  | 'created'
  | 'stock_in'
  | 'stock_out'
  | 'adjustment'
  | 'sale'
  | 'sale_return'
  | 'price'
  | 'availability'
  | 'visibility'
  | 'removed';

export interface ProductMovement {
  id: string;
  productId: string | null;
  productName: string;
  type: ProductMovementType;
  quantity: number;
  balanceAfter: number | null;
  fromValue: string | null;
  toValue: string | null;
  orderId: string | null;
  orderNumber: number | null;
  note: string;
  actorKind: 'system' | 'customer' | 'staff';
  actorName: string;
  createdAt: string;
}

export interface OrderMovementRow extends OrderMovement {
  orderId: string;
  orderNumber: number;
  customerName: string;
}

export interface ActivityRow {
  id: string;
  area: string;
  summary: string;
  actorName: string;
  createdAt: string;
}

// ---- people

export interface CustomerRow {
  phone: string;
  name: string;
  zoneName: string | null;
  orderCount: number;
  completedCount: number;
  abandonedCount: number;
  spent: number;
  lastOrderAt: string;
}

export interface CustomerAccount {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  reviewCount: number;
}

export interface Member {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  roleId: string;
  roleName: string;
  isOwner: boolean;
  permissions: Permission[];
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  isOwner: boolean;
  memberCount: number;
}

export interface PermissionGroup {
  label: string;
  permissions: { key: Permission; label: string }[];
}

// ---- dashboard

export interface Figures {
  registered: number;
  completed: number;
  lost: number;
  agreed: number;
  revenue: number;
  lostValue: number;
}

export interface DailyFigures {
  day: string;
  registered: number;
  completed: number;
  lost: number;
  revenue: number;
}

export interface Overview {
  range: { from: string; to: string; days: number };
  current: Figures;
  previous: Figures;
  daily: DailyFigures[];
  hours: { hour: number; total: number }[];
  topItems: { name: string; quantity: number; revenue: number }[];
  types: { type: OrderType; total: number }[];
  waiting: { pending: number; neverOpened: number; active: number; unpriced: number; reviews: number; bookings: number };
  lowStock: { id: string; name: string; stockQty: number; lowStockAt: number }[];
  latest: Pick<OrderBase, 'id' | 'number' | 'status' | 'type' | 'customerName' | 'total' | 'hasUnpricedItems' | 'createdAt'>[];
  isWhatsappMissing: boolean;
}
