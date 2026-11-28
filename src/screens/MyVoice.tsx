import { useState } from 'react';
import { Play, Plus, Trash2, Download, Database, LogOut, Upload, X, CheckCircle2 } from 'lucide-react';
import { Card, Pill, Toggle } from '../components/ui';
import type { Store } from '../hooks/useStore';
import { speak } from '../lib/command';
import { runCommand } from '../lib/runner';
import type { LangCode, ShopType } from '../types';

const LANGS: { code: LangCode; native: string; english: string }[] = [
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'en', native: 'English', english: 'India' },
];

const PERSONAS = [
  { name: 'Kore', desc: 'Warm & balanced' },
  { name: 'Zephyr', desc: 'Bright & welcoming' },
  { name: 'Puck', desc: 'Energetic & brisk' },
  { name: 'Charon', desc: 'Calm & steady' },
];

const SHOP_TYPES: ShopType[] = ['Other Small Business', 'Kirana / Grocery', 'Medical / Pharmacy', 'Bakery / Tea Stall'];

export function MyVoice({ store, onLogout }: { store: Store; onLogout: () => void }) {
  const { shop, voice } = store;
  const [dict, setDict] = useState({ word: '', meaning: '' });
  const [snip, setSnip] = useState({ label: '', command: '' });
  const [shopForm, setShopForm] = useState(shop);
  const [saved, setSaved] = useState(false);
  const [snipResult, setSnipResult] = useState<string | null>(null);

  const preview = (persona: string) => {
    speak(`Hello, this is ${persona}. Your shop summary is ready.`, voice.lockedLang, persona, voice.speakingSpeed);
  };

  const runSnippet = (command: string) => {
    if (!command.trim()) return;
    const outcome = runCommand(command, store, voice.lockedLang, voice);
    setSnipResult(outcome.msg);
    setTimeout(() => setSnipResult(null), 5000);
  };

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify({ customers: store.customers, transactions: store.transactions, notes: store.notes, dictionary: store.dictionary, snippets: store.snippets, shop }, null, 2)], { type: 'application/json' });
    download(blob, 'dukaan-dost-data.json');
  };
  const exportCSV = () => {
    const rows = [['customer', 'type', 'amount', 'note', 'date']];
    store.transactions.forEach((t) => rows.push([t.customerName, t.type, String(t.amount), t.note || '', new Date(t.createdAt).toISOString()]));
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    download(new Blob([csv], { type: 'text/csv' }), 'dukaan-dost-ledger.csv');
  };

  const saveShop = () => { store.setShop(shopForm); setSaved(true); setTimeout(() => setSaved(false), 2000); };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28 space-y-5">
      <h2 className="font-serif text-2xl font-semibold">My Voice & Shop Settings</h2>

      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-3">Locked Spoken & Reply Language</h3>
        <div className="grid grid-cols-3 gap-2">
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => store.setVoice({ ...voice, lockedLang: l.code })}
              className={`p-3 rounded-xl border-2 text-center transition ${voice.lockedLang === l.code ? 'border-purple bg-lavender/60' : 'border-ink/[0.06] bg-ivory'}`}>
              <p className="font-semibold text-base">{l.native}</p>
              <p className="text-xs text-ink-muted">{l.english}</p>
            </button>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-sm">Assistant Voice & Preview</h3>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-soft">Spoken Replies</span>
            <Toggle on={voice.spokenReplies} onChange={(v) => store.setVoice({ ...voice, spokenReplies: v })} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {PERSONAS.map((p) => (
            <div key={p.name} className={`p-3 rounded-xl border-2 flex items-center justify-between transition ${voice.voicePersona === p.name ? 'border-purple bg-lavender/50' : 'border-ink/[0.06]'}`}>
              <button onClick={() => store.setVoice({ ...voice, voicePersona: p.name })} className="text-left">
                <p className="font-semibold text-sm">{p.name}</p>
                <p className="text-xs text-ink-muted">{p.desc}</p>
              </button>
              <button onClick={() => preview(p.name)} className="h-8 w-8 grid place-items-center rounded-full bg-purple/10 text-purple-deep hover:bg-purple hover:text-white transition"><Play size={14} /></button>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-ink-soft">Slower</span>
            <span className="text-sm font-semibold text-purple-deep">{voice.speakingSpeed.toFixed(2)}x</span>
            <span className="text-xs text-ink-soft">Faster</span>
          </div>
          <input type="range" min={0.5} max={1.5} step={0.05} value={voice.speakingSpeed}
            onChange={(e) => store.setVoice({ ...voice, speakingSpeed: parseFloat(e.target.value) })} className="w-full" />
          <p className="text-center text-xs text-ink-muted mt-1">Natural</p>
        </div>

        <div className="mt-5">
          <p className="text-xs uppercase tracking-wider text-ink-muted mb-2">Conversation Style</p>
          <div className="flex gap-2">
            {(['Friendly', 'Professional', 'Casual'] as const).map((s) => (
              <Pill key={s} tone="lavender" active={voice.conversationStyle === s} onClick={() => store.setVoice({ ...voice, conversationStyle: s })}>{s}</Pill>
            ))}
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-1">Local Dictionary</h3>
        <p className="text-xs text-ink-muted mb-3">Teach Dukaan Dost your local shop words and product slang</p>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 mb-3">
          <input value={dict.word} onChange={(e) => setDict({ ...dict, word: e.target.value })} placeholder="Word (e.g. paruppu)" className="px-3 py-2.5 rounded-lg bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          <input value={dict.meaning} onChange={(e) => setDict({ ...dict, meaning: e.target.value })} placeholder="Meaning (e.g. Toor dal)" className="px-3 py-2.5 rounded-lg bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          <button onClick={() => { if (dict.word.trim()) { store.addDict(dict.word.trim(), dict.meaning.trim()); setDict({ word: '', meaning: '' }); } }}
            className="px-4 py-2.5 rounded-lg bg-lavender-deep text-purple-deep font-semibold text-sm flex items-center gap-1 justify-center"><Plus size={14} /> Add</button>
        </div>
        <div className="space-y-1.5">
          {store.dictionary.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-ivory">
              <p className="text-sm"><span className="font-semibold">{d.word}</span> <span className="text-ink-muted">→ {d.meaning}</span></p>
              <button onClick={() => store.removeDict(d.id)} className="text-ink-muted hover:text-red-500"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-1">Custom Voice Snippets</h3>
        <p className="text-xs text-ink-muted mb-3">One-tap voice shortcuts for commands you run every day</p>
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 mb-3">
          <input value={snip.label} onChange={(e) => setSnip({ ...snip, label: e.target.value })} placeholder="Shortcut label (e.g. Milk credit)" className="px-3 py-2.5 rounded-lg bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          <input value={snip.command} onChange={(e) => setSnip({ ...snip, command: e.target.value })} placeholder="Command phrase (e.g. Add 60 credit for Karthik)" className="px-3 py-2.5 rounded-lg bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          <button onClick={() => { if (snip.label.trim()) { store.addSnippet(snip.label.trim(), snip.command.trim()); setSnip({ label: '', command: '' }); } }}
            className="px-4 py-2.5 rounded-lg bg-lavender-deep text-purple-deep font-semibold text-sm flex items-center gap-1 justify-center"><Plus size={14} /> Add</button>
        </div>
        <div className="space-y-1.5">
          {store.snippets.map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-ivory">
              <div><p className="text-sm font-semibold">{s.label}</p><p className="text-xs text-ink-muted">{s.command}</p></div>
              <div className="flex gap-2">
                <button onClick={() => runSnippet(s.command)} className="h-8 w-8 grid place-items-center rounded-full bg-purple/10 text-purple-deep hover:bg-purple hover:text-white transition"><Play size={14} /></button>
                <button onClick={() => store.removeSnippet(s.id)} className="text-ink-muted hover:text-red-500"><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
        {snipResult && (
          <div className="mt-3 p-3 rounded-xl bg-lavender/60 flex items-start gap-2 fade-up">
            <CheckCircle2 size={16} className="text-purple-deep shrink-0 mt-0.5" />
            <p className="text-sm text-ink">{snipResult}</p>
          </div>
        )}
      </Card>

      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-3">Shop Details & Display</h3>
        <p className="text-xs text-ink-muted mb-4">Signed in as <span className="font-semibold text-ink">{shop.email}</span></p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <LabeledInput label="Shop Name" value={shopForm.shopName} onChange={(v) => setShopForm({ ...shopForm, shopName: v })} />
          <LabeledInput label="Owner Name" value={shopForm.ownerName} onChange={(v) => setShopForm({ ...shopForm, ownerName: v })} />
          <LabeledInput label="Phone" value={shopForm.phone} onChange={(v) => setShopForm({ ...shopForm, phone: v })} />
          <div>
            <label className="text-xs text-ink-muted">Shop Type</label>
            <select value={shopForm.shopType} onChange={(e) => setShopForm({ ...shopForm, shopType: e.target.value as ShopType })} className="w-full mt-1 px-3 py-2.5 rounded-lg bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm">
              {SHOP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <LabeledInput label="Currency" value={shopForm.currency} onChange={(v) => setShopForm({ ...shopForm, currency: v })} />
          <LabeledInput label="Theme" value={shopForm.theme} onChange={(v) => setShopForm({ ...shopForm, theme: v })} />
        </div>
        <button onClick={saveShop} className="mt-4 w-full py-3 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold text-sm">
          {saved ? 'Saved!' : 'Save Shop Profile'}
        </button>
      </Card>

      <Card className="p-5">
        <h3 className="font-semibold text-sm mb-3">Data & Account</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <ActionBtn icon={<Download size={15} />} label="Export JSON" onClick={exportJSON} />
          <ActionBtn icon={<Download size={15} />} label="Export CSV" onClick={exportCSV} />
          <ActionBtn icon={<Upload size={15} />} label="Load Sample" onClick={store.loadSampleCustomers} />
          <ActionBtn icon={<X size={15} />} label="Clear Data" onClick={store.clearShopData} danger />
        </div>
        <p className="text-xs text-ink-muted mt-3 flex items-center gap-1.5"><Database size={12} /> Local persistence active · PWA ready (com.dukaandost.ai)</p>
        <button onClick={onLogout} className="mt-4 w-full py-3 rounded-xl bg-white border border-ink/10 text-ink font-semibold text-sm flex items-center justify-center gap-2 hover:bg-ivory"><LogOut size={16} /> Logout</button>
      </Card>
    </div>
  );
}

function LabeledInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs text-ink-muted">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-lg bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
    </div>
  );
}
function ActionBtn({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1.5 py-3 rounded-xl border text-xs font-medium ${danger ? 'border-red-200 text-red-500 hover:bg-red-50' : 'border-ink/[0.06] text-ink-soft hover:bg-lavender/50'}`}>
      {icon}{label}
    </button>
  );
}
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
