import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthUser, Customer, DictEntry, Note, ShopProfile, Snippet, Transaction, VoiceSettings } from '../types';

const KEY = 'dukaan-dost-v1';

interface PersistState {
  auth: AuthUser | null;
  customers: Customer[];
  transactions: Transaction[];
  notes: Note[];
  dictionary: DictEntry[];
  snippets: Snippet[];
  shop: ShopProfile;
  voice: VoiceSettings;
  remember: boolean;
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const DEFAULT_SHOP: ShopProfile = {
  shopName: 'Botrix store',
  ownerName: 'Botrix',
  email: '',
  phone: '9876543210',
  shopType: 'Other Small Business',
  currency: 'INR (₹)',
  theme: 'Warm Ivory (Light)',
};

const DEFAULT_VOICE: VoiceSettings = {
  spokenReplies: true,
  voicePersona: 'Kore',
  speakingSpeed: 1,
  conversationStyle: 'Friendly',
  lockedLang: 'en',
};

const SEED_DICT: DictEntry[] = [
  { id: uid(), word: 'udhaar', meaning: 'Customer credit' },
  { id: uid(), word: 'kadam', meaning: 'Tamil: Customer credit' },
  { id: uid(), word: 'baaki', meaning: 'Outstanding balance' },
];

const SEED_SNIPPETS: Snippet[] = [
  { id: uid(), label: "Today's business summary", command: 'business summary today' },
  { id: uid(), label: 'Pending payments list', command: 'pending payments list' },
];

function load(): PersistState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        auth: parsed.auth ?? null,
        customers: parsed.customers ?? [],
        transactions: parsed.transactions ?? [],
        notes: parsed.notes ?? [],
        dictionary: parsed.dictionary ?? SEED_DICT,
        snippets: parsed.snippets ?? SEED_SNIPPETS,
        shop: { ...DEFAULT_SHOP, ...parsed.shop },
        voice: { ...DEFAULT_VOICE, ...parsed.voice },
        remember: parsed.remember ?? true,
      };
    }
  } catch {}
  return {
    auth: null,
    customers: [],
    transactions: [],
    notes: [],
    dictionary: SEED_DICT,
    snippets: SEED_SNIPPETS,
    shop: DEFAULT_SHOP,
    voice: DEFAULT_VOICE,
    remember: true,
  };
}

export function useStore() {
  const [state, setState] = useState<PersistState>(load);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }, [state]);

  const update = useCallback((p: Partial<PersistState>) => setState((s) => ({ ...s, ...p })), []);

  const setAuth = useCallback((auth: AuthUser | null) => setState((s) => ({ ...s, auth })), []);
  const setRemember = useCallback((remember: boolean) => setState((s) => ({ ...s, remember })), []);

  const ensureCustomer = useCallback((name: string, phone?: string): Customer => {
    let created: Customer | null = null;
    setState((s) => {
      const existing = s.customers.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (existing) { created = existing; return s; }
      created = { id: uid(), name, phone, outstanding: 0, createdAt: Date.now() };
      return { ...s, customers: [...s.customers, created] };
    });
    return created ?? { id: uid(), name, phone, outstanding: 0, createdAt: Date.now() };
  }, []);

  const addCredit = useCallback((name: string, amount: number, note?: string): Transaction => {
    let txn: Transaction | null = null;
    setState((s) => {
      let cust = s.customers.find((c) => c.name.toLowerCase() === name.toLowerCase());
      const customers = cust ? s.customers : [...s.customers, { id: uid(), name, outstanding: 0, createdAt: Date.now() }];
      cust = cust ?? customers[customers.length - 1];
      const updated = customers.map((c) => c.id === cust!.id ? { ...c, outstanding: c.outstanding + amount } : c);
      txn = { id: uid(), customerId: cust.id, customerName: cust.name, type: 'credit', amount, note: note || 'Credit given', createdAt: Date.now() };
      return { ...s, customers: updated, transactions: [txn!, ...s.transactions] };
    });
    return txn ?? { id: uid(), customerId: '', customerName: name, type: 'credit', amount, note, createdAt: Date.now() };
  }, []);

  const addPayment = useCallback((name: string, amount: number, note?: string): Transaction => {
    let txn: Transaction | null = null;
    setState((s) => {
      let cust = s.customers.find((c) => c.name.toLowerCase() === name.toLowerCase());
      const customers = cust ? s.customers : [...s.customers, { id: uid(), name, outstanding: 0, createdAt: Date.now() }];
      cust = cust ?? customers[customers.length - 1];
      const updated = customers.map((c) => c.id === cust!.id ? { ...c, outstanding: Math.max(0, c.outstanding - amount) } : c);
      txn = { id: uid(), customerId: cust.id, customerName: cust.name, type: 'payment', amount, note: note || 'Payment received', createdAt: Date.now() };
      return { ...s, customers: updated, transactions: [txn!, ...s.transactions] };
    });
    return txn ?? { id: uid(), customerId: '', customerName: name, type: 'payment', amount, note, createdAt: Date.now() };
  }, []);

  const addCustomer = useCallback((name: string, phone?: string, openingBalance = 0): Customer => {
    let created: Customer | null = null;
    setState((s) => {
      const existing = s.customers.find((c) => c.name.toLowerCase() === name.toLowerCase());
      if (existing) { created = existing; return s; }
      created = { id: uid(), name, phone, outstanding: openingBalance, createdAt: Date.now() };
      return { ...s, customers: [...s.customers, created] };
    });
    return created ?? { id: uid(), name, phone, outstanding: openingBalance, createdAt: Date.now() };
  }, []);

  const hasCustomer = useCallback((name: string): boolean => {
    return state.customers.some((c) => c.name.toLowerCase() === name.toLowerCase());
  }, [state.customers]);

  const removeCustomer = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      customers: s.customers.filter((c) => c.id !== id),
      transactions: s.transactions.filter((t) => t.customerId !== id),
    }));
  }, []);

  const undoTxn = useCallback((txnId: string) => {
    setState((s) => {
      const txn = s.transactions.find((t) => t.id === txnId);
      if (!txn || txn.undone) return s;
      const delta = txn.type === 'credit' ? -txn.amount : txn.amount;
      const customers = s.customers.map((c) => c.id === txn.customerId ? { ...c, outstanding: Math.max(0, c.outstanding + delta) } : c);
      const transactions = s.transactions.map((t) => t.id === txnId ? { ...t, undone: true } : t);
      return { ...s, customers, transactions };
    });
  }, []);

  const addNote = useCallback((title: string, content: string, voice = false): Note => {
    const note: Note = { id: uid(), title, content, createdAt: Date.now(), updatedAt: Date.now(), voice };
    setState((s) => ({ ...s, notes: [note, ...s.notes] }));
    return note;
  }, []);

  const updateNote = useCallback((id: string, title: string, content: string) => {
    setState((s) => ({ ...s, notes: s.notes.map((n) => n.id === id ? { ...n, title, content, updatedAt: Date.now() } : n) }));
  }, []);

  const deleteNote = useCallback((id: string) => setState((s) => ({ ...s, notes: s.notes.filter((n) => n.id !== id) })), []);

  const addDict = useCallback((word: string, meaning: string) => {
    setState((s) => ({ ...s, dictionary: [{ id: uid(), word, meaning }, ...s.dictionary] }));
  }, []);
  const removeDict = useCallback((id: string) => setState((s) => ({ ...s, dictionary: s.dictionary.filter((d) => d.id !== id) })), []);

  const addSnippet = useCallback((label: string, command: string) => {
    setState((s) => ({ ...s, snippets: [{ id: uid(), label, command }, ...s.snippets] }));
  }, []);
  const removeSnippet = useCallback((id: string) => setState((s) => ({ ...s, snippets: s.snippets.filter((n) => n.id !== id) })), []);

  const setShop = useCallback((shop: ShopProfile) => setState((s) => ({ ...s, shop })), []);
  const setVoice = useCallback((voice: VoiceSettings) => setState((s) => ({ ...s, voice })), []);

  const loadSampleCustomers = useCallback(() => {
    setState((s) => {
      const existing = new Set(s.customers.map((c) => c.name.toLowerCase()));
      const now = Date.now();
      const samples: Customer[] = [
        { id: uid(), name: 'Karthik', phone: '9876500001', outstanding: 250, createdAt: now - 86400000 * 5 },
        { id: uid(), name: 'Suresh', phone: '9876500002', outstanding: 0, createdAt: now - 86400000 * 3 },
        { id: uid(), name: 'Lakshmi', phone: '9876500003', outstanding: 540, createdAt: now - 86400000 * 2 },
        { id: uid(), name: 'Ravi', phone: '9876500004', outstanding: 120, createdAt: now },
        { id: uid(), name: 'Anjali', phone: '9876500005', outstanding: 0, createdAt: now },
      ];
      const newOnes = samples.filter((c) => !existing.has(c.name.toLowerCase()));
      const newTxns: Transaction[] = newOnes.flatMap((c) => {
        const txns: Transaction[] = [];
        if (c.outstanding > 0) txns.push({ id: uid(), customerId: c.id, customerName: c.name, type: 'credit', amount: c.outstanding, note: 'Opening credit', createdAt: c.createdAt });
        return txns;
      });
      return { ...s, customers: [...s.customers, ...newOnes], transactions: [...newTxns, ...s.transactions] };
    });
  }, []);

  const clearShopData = useCallback(() => setState((s) => ({ ...s, customers: [], transactions: [], notes: [] })), []);

  return {
    ...state,
    update, setAuth, setRemember,
    ensureCustomer, addCredit, addPayment, addCustomer, hasCustomer, removeCustomer, undoTxn,
    addNote, updateNote, deleteNote,
    addDict, removeDict, addSnippet, removeSnippet,
    setShop, setVoice,
    loadSampleCustomers, clearShopData,
  };
}

export type Store = ReturnType<typeof useStore>;
