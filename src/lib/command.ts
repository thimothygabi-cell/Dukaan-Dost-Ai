import type { ParseResult } from '../types';

const NUM_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100, twohundred: 200, fivehundred: 500, thousand: 1000,
};

const STOPWORDS = new Set([
  'add', 'credit', 'give', 'gave', 'took', 'take', 'paid', 'pay', 'payment', 'received', 'collected',
  'repay', 'settle', 'clear', 'udhar', 'udhaar', 'udhaar', 'baaki', 'baaki', 'kadam', 'rupaye',
  'rupees', 'rupee', 'rs', 'r', 'for', 'to', 'from', 'of', 'the', 'a', 'an', 'new', 'customer',
  'create', 'phone', 'mobile', 'no', 'number', 'note', 'reminder', 'jot', 'remember', 'order',
  'stock', 'and', 'please', 'kar', 'karo', 'de', 'do', 'lena', 'lenaa', 'dena', 'denaa',
  'put', 'enter', 'record', 'balance', 'outstanding', 'list', 'summary', 'today', 'business',
  'pending', 'payments', 'all', 'my', 'shop',
]);

function extractAmount(text: string): number | undefined {
  const lower = text.toLowerCase();
  const digitMatch = lower.match(/(\d+(?:\.\d+)?)/);
  if (digitMatch) return parseFloat(digitMatch[1]);
  let total: number | undefined;
  let found = false;
  for (const [w, n] of Object.entries(NUM_WORDS)) {
    if (new RegExp(`\\b${w}\\b`).test(lower)) {
      if (!found) { total = n; found = true; }
      else if (total! < 100 && n >= 100) total = total! * n;
      else total = total! + n;
    }
  }
  return total;
}

function extractPhone(text: string): string | undefined {
  const m = text.match(/(\d{10})/);
  return m ? m[1] : undefined;
}

function extractName(text: string): string | undefined {
  const lower = text.toLowerCase();
  const phoneStripped = lower.replace(/\d{10}/, ' ');
  const tokens = phoneStripped.split(/[^a-z\u0b80-\u0bff\u0900-\u097f]+/).filter(Boolean);

  const candidates = tokens.filter((t) => t.length >= 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
  if (candidates.length === 0) return undefined;

  for (const c of candidates) {
    if (c.length >= 3) return capitalize(c);
  }
  return capitalize(candidates[0]);
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const PAYMENT_VERBS = ['paid', 'pay', 'payment', 'received', 'collected', 'repay', 'repaid', 'settle', 'settled', 'clear', 'cleared', 'gave back', 'returned'];
const CREDIT_VERBS = ['add', 'credit', 'give', 'gave', 'took', 'take', 'udhar', 'udhaar', 'baaki', 'baaki', 'kadam', 'lena', 'lenaa'];

export function parseCommand(raw: string): ParseResult {
  const text = raw.trim();
  const lower = text.toLowerCase();

  if (!text) return { kind: 'unknown', raw: text };

  if (/(summary|business today|today's business|today business|pending|outstanding|baaki list|udhar list|payments list|collection list)/.test(lower)) {
    return { kind: 'summary', raw: text };
  }

  if (/new customer|add customer|create customer|register customer/.test(lower)) {
    const name = extractName(text.replace(/new customer|add customer|create customer|register customer/gi, ' '));
    return { kind: 'add-customer', customerName: name || 'New Customer', phone: extractPhone(text), raw: text };
  }

  const hasAmount = /\d/.test(lower) || Object.keys(NUM_WORDS).some((w) => new RegExp(`\\b${w}\\b`).test(lower));

  const isPayment = PAYMENT_VERBS.some((v) => lower.includes(v)) || /(received from|collected from|gave back)/.test(lower);
  const isCredit = CREDIT_VERBS.some((v) => lower.includes(v));

  if (hasAmount && isPayment) {
    const name = extractName(text);
    const amount = extractAmount(text);
    return { kind: 'add-payment', customerName: name, amount, raw: text };
  }

  if (hasAmount && isCredit) {
    const name = extractName(text);
    const amount = extractAmount(text);
    return { kind: 'add-credit', customerName: name, amount, raw: text };
  }

  if (hasAmount) {
    const name = extractName(text);
    if (name) {
      const amount = extractAmount(text);
      return { kind: 'add-credit', customerName: name, amount, raw: text };
    }
  }

  if (/note|reminder|jot|remember|order|stock/.test(lower)) {
    return { kind: 'note', note: text, raw: text };
  }

  return { kind: 'unknown', raw: text };
}

export function speak(text: string, lang: string, voiceName: string, rate: number) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const v = voices.find((vv) => vv.name === voiceName) || voices.find((vv) => vv.lang.startsWith(lang));
    if (v) u.voice = v;
    u.lang = lang === 'ta' ? 'ta-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
    u.rate = rate;
    window.speechSynthesis.speak(u);
  } catch {}
}
