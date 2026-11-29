import { useCallback, useEffect, useRef, useState } from 'react';
import type { AuthUser, Customer, DictEntry, Note, ShopProfile, Snippet, Transaction, VoiceSettings } from '../types';

const SESSION_KEY = 'dukaan-dost-session';
const userDataKey = (email: string) => `dukaan-dost-user:${normalizeEmail(email)}`;

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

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

function defaultShopFor(auth: AuthUser): ShopProfile {
  return {
    shopName: auth.shopName || `${auth.ownerName}'s Shop`,
    ownerName: auth.ownerName,
    email: auth.email,
    phone: '',
    shopType: 'Other Small Business',
    currency: 'INR (₹)',
    theme: 'Warm Ivory (Light)',
  };
}

interface UserData {
  customers: Customer[];
  transactions: Transaction[];
  notes: Note[];
  dictionary: DictEntry[];
  snippets: Snippet[];
  shop: ShopProfile;
  voice: VoiceSettings;
}

function emptyUserData(auth: AuthUser): UserData {
  return {
    customers: [],
    transactions: [],
    notes: [],
    dictionary: SEED_DICT,
    snippets: SEED_SNIPPETS,
    shop: defaultShopFor(auth),
    voice: { ...DEFAULT_VOICE },
  };
}

function loadUserData(auth: AuthUser): UserData {
  try {
    const raw = localStorage.getItem(userDataKey(auth.email));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        customers: parsed.customers ?? [],
        transactions: parsed.transactions ?? [],
        notes: parsed.notes ?? [],
        dictionary: parsed.dictionary ?? SEED_DICT,
        snippets: parsed.snippets ?? SEED_SNIPPETS,
        shop: { ...defaultShopFor(auth), ...parsed.shop, email: auth.email },
        voice: { ...DEFAULT_VOICE, ...parsed.voice },
      };
    }
  } catch {}
  return emptyUserData(auth);
}

function saveUserData(auth: AuthUser, data: UserData) {
  try { localStorage.setItem(userDataKey(auth.email), JSON.stringify(data)); } catch {}
}

interface SessionState {
  auth: AuthUser | null;
  remember: boolean;
}

function loadSession(): SessionState {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { auth: parsed.auth ?? null, remember: parsed.remember ?? true };
    }
  } catch {}
  return { auth: null, remember: true };
}

function saveSession(s: SessionState) {
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch {}
}

interface PersistState extends UserData {
  auth: AuthUser | null;
  remember: boolean;
}

function initialState(): PersistState {
  const session = loadSession();
  if (session.auth) {
    const data = loadUserData(session.auth);
    return { ...data, auth: session.auth, remember: session.remember };
  }
  return { ...emptyUserData({ email: '', ownerName: '', shopName: '' }), auth: null, remember: session.remember };
}

export function useStore() {
  const [state, setState] = useState<PersistState>(initialState);
  const prevEmailRef = useRef(state.auth?.email ?? null);

  useEffect(() => {
    const currentEmail = state.auth?.email ?? null;
    if (currentEmail && currentEmail !== prevEmailRef.current) {
      prevEmailRef.current = currentEmail;
    }
    if (state.auth) {
      saveUserData(state.auth, {
        customers: state.customers,
        transactions: state.transactions,
        notes: state.notes,
        dictionary: state.dictionary,
        snippets: state.snippets,
        shop: state.shop,
        voice: state.voice,
      });
    }
    saveSession({ auth: state.remember ? state.auth : null, remember: state.remember });
  }, [state]);

  const setAuth = useCallback((auth: AuthUser | null) => {
    setState((s) => {
      if (s.auth) saveUserData(s.auth, {
        customers: s.customers, transactions: s.transactions, notes: s.notes,
        dictionary: s.dictionary, snippets: s.snippets, shop: s.shop, voice: s.voice,
      });
      if (!auth) {
        prevEmailRef.current = null;
        return { ...emptyUserData({ email: '', ownerName: '', shopName: '' }), auth: null, remember: s.remember };
      }
      prevEmailRef.current = auth.email;
      const data = loadUserData(auth);
      return { ...data, auth, remember: s.remember };
    });
  }, []);

  const setRemember = useCallback((remember: boolean) => setState((s) => ({ ...s, remember })), []);

  const update = useCallback((p: Partial<PersistState>) => setState((s) => ({ ...s, ...p })), []);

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
