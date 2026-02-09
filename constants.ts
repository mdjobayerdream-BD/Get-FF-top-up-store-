
import { Category, Tag, Package, SiteSettings } from './types';

export const INITIAL_PACKAGES: Package[] = [
  { id: '1', name: '25 Diamonds', amount: 25, price: 25, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.NONE },
  { id: '2', name: '50 Diamonds', amount: 50, price: 45, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.NONE },
  { id: '3', name: '115 Diamonds', amount: 115, price: 85, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.POPULAR },
  { id: '4', name: '240 Diamonds', amount: 240, price: 165, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.NONE },
  { id: '5', name: '355 Diamonds', amount: 355, price: 245, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.HOT },
  { id: '6', name: '480 Diamonds', amount: 480, price: 330, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.NONE },
  { id: '7', name: '610 Diamonds', amount: 610, price: 410, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.NONE },
  { id: '8', name: '1240 Diamonds', amount: 1240, price: 820, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.HOT },
  { id: '9', name: '2530 Diamonds', amount: 2530, price: 1650, category: Category.FREE_FIRE, deliveryTime: '1-10 Min', tag: Tag.NONE },
  { id: '10', name: 'Weekly Membership', amount: 'Weekly', price: 180, category: Category.MEMBERSHIP, deliveryTime: 'Instant', tag: Tag.POPULAR },
  { id: '11', name: 'Monthly Membership', amount: 'Monthly', price: 780, category: Category.MEMBERSHIP, deliveryTime: 'Instant', tag: Tag.HOT },
  { id: '12', name: 'Weekly + Monthly Combo', amount: 'Combo', price: 950, category: Category.MEMBERSHIP, deliveryTime: 'Instant', tag: Tag.NEW },
  { id: '13', name: 'YouTube Premium 1 Month', amount: '1 Month', price: 150, category: Category.SUBSCRIPTIONS, deliveryTime: '1-2 Hours', tag: Tag.NONE },
  { id: '14', name: 'Netflix Premium 1 Month', amount: '1 Month', price: 350, category: Category.SUBSCRIPTIONS, deliveryTime: '1-2 Hours', tag: Tag.NONE },
  { id: '15', name: 'Canva Pro Yearly', amount: '1 Year', price: 99, category: Category.SUBSCRIPTIONS, deliveryTime: 'Instant', tag: Tag.POPULAR }
];

export const INITIAL_SETTINGS: SiteSettings = {
  siteName: 'Jio TopUp Store',
  marqueeText: '🔥 Special Offer: Get Extra 10% Diamonds on first TopUp! 💎 Instant delivery active 24/7! 🔥 Contact support for any issues.',
  heroBannerUrl: 'https://picsum.photos/seed/freefire/1200/400',
  bkashNumber: '01619789895',
  nagadNumber: '01619789895',
  binanceId: '1210169527',
  telegramLink: 'https://t.me/jiotopup',
  whatsappNumber: '01619789895',
  taxRate: 5,
  notice: 'Welcome to Jio TopUp Store! Use correct Player UID to avoid delays.'
};

export const ADMIN_UID = '7382970242';
