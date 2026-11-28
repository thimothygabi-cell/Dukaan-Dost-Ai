export type LangCode = 'en' | 'ta' | 'hi';

export type ShopType =
  | 'Other Small Business'
  | 'Kirana / Grocery'
  | 'Medical / Pharmacy'
  | 'Bakery / Tea Stall';

export interface ShopProfile {
  shopName: string;
  ownerName: string;
  email: string;
  phone: string;
  shopType: ShopType;
  currency: string;
  theme: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  outstanding: number;
  createdAt: number;
}

export type TxnType = 'credit' | 'payment' | 'note';

export interface Transaction {
  id: string;
  customerId: string;
  customerName: string;
  type: TxnType;
  amount: number;
  note?: string;
  createdAt: number;
  undone?: boolean;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
  voice?: boolean;
}

export interface DictEntry {
  id: string;
  word: string;
  meaning: string;
}

export interface Snippet {
  id: string;
  label: string;
  command: string;
}

export interface VoiceSettings {
  spokenReplies: boolean;
  voicePersona: string;
  speakingSpeed: number;
  conversationStyle: 'Friendly' | 'Professional' | 'Casual';
  lockedLang: LangCode;
}

export interface AuthUser {
  email: string;
  shopName: string;
  ownerName: string;
}

export interface ParseResult {
  kind: 'add-credit' | 'add-payment' | 'add-customer' | 'note' | 'summary' | 'unknown';
  customerName?: string;
  amount?: number;
  phone?: string;
  note?: string;
  raw: string;
}
