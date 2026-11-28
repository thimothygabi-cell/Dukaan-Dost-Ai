import { useState } from 'react';
import { UserPlus, Mic } from 'lucide-react';
import { Modal } from './ui';
import { useVoice } from '../hooks/useVoice';
import type { Store } from '../hooks/useStore';
import { confirmNewCustomer, type RunOutcome } from '../lib/runner';
import type { LangCode, VoiceSettings } from '../types';

export interface PendingConfirm {
  customerName: string;
  amount: number;
  action: 'add-credit' | 'add-payment';
  phone?: string;
}

const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function NewCustomerModal({
  open,
  pending,
  store,
  lang,
  voice,
  onDone,
  onClose,
}: {
  open: boolean;
  pending: PendingConfirm | null;
  store: Store;
  lang: LangCode;
  voice: VoiceSettings;
  onDone: (outcome: RunOutcome) => void;
  onClose: () => void;
}) {
  const [phone, setPhone] = useState('');
  const voiceHook = useVoice();

  const save = () => {
    if (!pending) return;
    const outcome = confirmNewCustomer(store, lang, voice, pending, phone);
    setPhone('');
    onDone(outcome);
  };

  const cancel = () => { setPhone(''); onClose(); };

  const listenPhone = () => {
    if (voiceHook.listening) { voiceHook.stop(); return; }
    voiceHook.start(lang, (txt) => {
      const digits = txt.replace(/\D/g, '').slice(0, 10);
      setPhone(digits);
    });
  };

  if (!pending) return null;

  return (
    <Modal open={open} onClose={cancel} title="New Customer Confirmation">
      <div className="text-center mb-5">
        <div className="mx-auto mb-3 h-14 w-14 rounded-2xl bg-lavender text-purple-deep grid place-items-center">
          <UserPlus size={26} />
        </div>
        <p className="font-serif text-lg font-semibold">Can I add a customer called {pending.customerName}?</p>
        <p className="text-sm text-ink-soft mt-1">
          {pending.action === 'add-credit' ? 'Pending credit' : 'Pending payment'}: <span className="font-semibold text-purple-deep">{fmt(pending.amount)}</span>
        </p>
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs text-ink-muted">Mobile Number (optional)</label>
          <div className="flex gap-2 mt-1">
            <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="e.g. 9876543210" inputMode="numeric"
              className="flex-1 px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
            <button onClick={listenPhone} aria-label="Speak mobile number"
              className={`h-[46px] w-[46px] grid place-items-center rounded-xl shrink-0 transition ${voiceHook.listening ? 'bg-red-500 text-white mic-pulse' : 'bg-lavender text-purple-deep hover:bg-purple hover:text-white'}`}>
              <Mic size={18} />
            </button>
          </div>
          {voiceHook.transcript && <p className="text-xs text-ink-muted mt-1 italic">Heard: "{voiceHook.transcript}"</p>}
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={cancel} className="flex-1 py-3 rounded-xl bg-white border border-ink/10 text-ink font-semibold text-sm">Cancel</button>
          <button onClick={save} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold text-sm">Save & Add {pending.action === 'add-credit' ? 'Credit' : 'Payment'}</button>
        </div>
        <p className="text-center text-xs text-ink-muted">You can add the customer without a phone number too.</p>
      </div>
    </Modal>
  );
}
