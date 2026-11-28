import { parseCommand, speak } from './command';
import type { Store } from '../hooks/useStore';
import type { LangCode, VoiceSettings } from '../types';

const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const isToday = (t: number) => new Date(t).toDateString() === new Date().toDateString();

export interface RunOutcome {
  msg: string;
  txnId?: string;
  kind: string;
  needsConfirm?: {
    customerName: string;
    amount: number;
    action: 'add-credit' | 'add-payment';
    phone?: string;
  };
}

function todayTotal(store: Store, type: 'credit' | 'payment'): number {
  return store.transactions.filter((x) => x.type === type && !x.undone && isToday(x.createdAt)).reduce((s, x) => s + x.amount, 0);
}

export function runCommand(text: string, store: Store, lang: LangCode, voice: VoiceSettings, onSummary?: () => void): RunOutcome {
  const r = parseCommand(text);

  if (r.kind === 'add-credit' && r.customerName && r.amount) {
    const exists = store.customers.some((c) => c.name.toLowerCase() === r.customerName!.toLowerCase());
    if (!exists) {
      if (voice.spokenReplies) speak(`Can I add a new customer called ${r.customerName}?`, lang, voice.voicePersona, voice.speakingSpeed);
      return {
        msg: `Can I add a customer called ${r.customerName}?`,
        kind: 'needs-confirm',
        needsConfirm: { customerName: r.customerName, amount: r.amount, action: 'add-credit', phone: r.phone },
      };
    }
    const t = store.addCredit(r.customerName, r.amount, r.note || 'Credit given');
    const tc = todayTotal(store, 'credit');
    const msg = `Added ${fmt(r.amount)} credit to ${t.customerName}. Today's credit given is now ${fmt(tc)}.`;
    if (voice.spokenReplies) speak(`Added ${r.amount} rupees credit to ${t.customerName}. Today's credit given is now ${tc} rupees.`, lang, voice.voicePersona, voice.speakingSpeed);
    return { msg, txnId: t.id, kind: r.kind };
  }

  if (r.kind === 'add-payment' && r.customerName && r.amount) {
    const exists = store.customers.some((c) => c.name.toLowerCase() === r.customerName!.toLowerCase());
    if (!exists) {
      if (voice.spokenReplies) speak(`Can I add a new customer called ${r.customerName}?`, lang, voice.voicePersona, voice.speakingSpeed);
      return {
        msg: `Can I add a customer called ${r.customerName}?`,
        kind: 'needs-confirm',
        needsConfirm: { customerName: r.customerName, amount: r.amount, action: 'add-payment', phone: r.phone },
      };
    }
    const t = store.addPayment(r.customerName, r.amount, r.note || 'Payment received');
    const tr = todayTotal(store, 'payment');
    const msg = `Recorded ${fmt(r.amount)} payment from ${t.customerName}. Today's repayments are now ${fmt(tr)}.`;
    if (voice.spokenReplies) speak(`Recorded ${r.amount} rupees payment from ${t.customerName}. Today's repayments are now ${tr} rupees.`, lang, voice.voicePersona, voice.speakingSpeed);
    return { msg, txnId: t.id, kind: r.kind };
  }

  if (r.kind === 'add-customer') {
    const c = store.addCustomer(r.customerName!, r.phone);
    const msg = `Added new customer ${c.name}.`;
    if (voice.spokenReplies) speak(`New customer ${c.name} added.`, lang, voice.voicePersona, voice.speakingSpeed);
    return { msg, kind: r.kind };
  }

  if (r.kind === 'summary') {
    const totalOut = store.customers.reduce((s, c) => s + c.outstanding, 0);
    const tc = todayTotal(store, 'credit');
    const tr = todayTotal(store, 'payment');
    const msg = `Today: ${fmt(tc)} credit given, ${fmt(tr)} collected, ${fmt(totalOut)} outstanding.`;
    if (voice.spokenReplies) speak(`Today ${tc} rupees credit given, ${tr} rupees collected, ${totalOut} rupees outstanding.`, lang, voice.voicePersona, voice.speakingSpeed);
    onSummary?.();
    return { msg, kind: r.kind };
  }

  if (r.kind === 'note') {
    store.addNote('Voice note', text.replace(/^(note|reminder|jot|remember)[:\s]*/i, ''), true);
    const msg = 'Saved as a note in Scratchpad.';
    if (voice.spokenReplies) speak('Saved as a note.', lang, voice.voicePersona, voice.speakingSpeed);
    return { msg, kind: r.kind };
  }

  const msg = `I didn't catch that. Try: "Karthik, add 10 rupees" or "Lakshmi paid 50".`;
  return { msg, kind: r.kind };
}

export function confirmNewCustomer(
  store: Store,
  lang: LangCode,
  voice: VoiceSettings,
  confirm: { customerName: string; amount: number; action: 'add-credit' | 'add-payment'; phone?: string },
  phone?: string,
): RunOutcome {
  const c = store.addCustomer(confirm.customerName, phone?.trim() || undefined);
  if (confirm.action === 'add-credit') {
    const t = store.addCredit(confirm.customerName, confirm.amount, 'Credit given');
    const tc = todayTotal(store, 'credit');
    const msg = `Added ${fmt(confirm.amount)} credit to ${c.name}. Today's credit given is now ${fmt(tc)}.`;
    if (voice.spokenReplies) speak(`Added ${confirm.amount} rupees credit to ${c.name}. Today's credit given is now ${tc} rupees.`, lang, voice.voicePersona, voice.speakingSpeed);
    return { msg, txnId: t.id, kind: 'add-credit' };
  }
  const t = store.addPayment(confirm.customerName, confirm.amount, 'Payment received');
  const tr = todayTotal(store, 'payment');
  const msg = `Recorded ${fmt(confirm.amount)} payment from ${c.name}. Today's repayments are now ${fmt(tr)}.`;
  if (voice.spokenReplies) speak(`Recorded ${confirm.amount} rupees payment from ${c.name}. Today's repayments are now ${tr} rupees.`, lang, voice.voicePersona, voice.speakingSpeed);
  return { msg, txnId: t.id, kind: 'add-payment' };
}
