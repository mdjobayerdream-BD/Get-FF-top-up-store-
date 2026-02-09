
export enum Category {
  FREE_FIRE = 'Free Fire',
  MEMBERSHIP = 'Membership',
  SUBSCRIPTIONS = 'Subscriptions',
  VOUCHER = 'Voucher',
  OTHERS = 'Others'
}

export enum OrderStatus {
  PENDING = 'Pending',
  PROCESSING = 'Processing',
  COMPLETED = 'Completed',
  REJECTED = 'Rejected'
}

export enum Tag {
  HOT = 'HOT',
  POPULAR = 'POPULAR',
  NEW = 'NEW',
  NONE = ''
}

export interface Package {
  id: string;
  name: string;
  amount: number | string;
  price: number;
  category: Category;
  deliveryTime: string;
  tag: Tag;
  description?: string;
}

export interface Order {
  id: string;
  userId: string;
  packageId: string;
  packageName: string;
  amount: number;
  totalPayable: number;
  playerUid?: string;
  playerName?: string;
  status: OrderStatus;
  timestamp: number;
  senderNumber: string;
  transactionId: string;
  paymentMethod: string;
}

export interface User {
  id: string;
  name: string;
  balance: number;
  isAdmin: boolean;
  uid: string;
}

export interface SiteSettings {
  siteName: string;
  marqueeText: string;
  heroBannerUrl: string;
  bkashNumber: string;
  nagadNumber: string;
  binanceId: string;
  telegramLink: string;
  whatsappNumber: string;
  taxRate: number; // Percentage
  notice: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}
