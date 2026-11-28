import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, Sparkles, BookOpen, TrendingUp, HandCoins, Wallet, Undo, AlertCircle, X } from 'lucide-react';
import { Card, MicBadge, Modal, Pill, EmptyState } from '../components/ui';
import { MicButton } from '../components/MicButton';
import { NewCustomerModal, type PendingConfirm } from '../components/NewCustomerModal';
import type { Store } from '../hooks/useStore';
import { useVoice } from '../hooks/useVoice';
import { runCommand, type RunOutcome } from '../lib/runner';

const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const isToday = (t: number) => new Date(t).toDateString() === new Date().toDateString();

export function Notetaker({ store, onOpenLedger }: { store: Store; onOpenLedger: () => void }) {
  const { shop, voice } = store;
  const voiceHook = useVoice();
  const [searchOpen, setSearchOpen] = useState(false);
  const [insightsOpen, setInsightsOpen] = useState(false);
  const [last, setLast] = useState<RunOutcome | null>(null);
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const dateStr = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });
  }, []);

  const totalOutstanding = store.customers.reduce((s, c) => s + c.outstanding, 0);
  const followUp = store.customers.filter((c) => c.outstanding > 0).length;
  const todayCreditTxns = store.transactions.filter((t) => t.type === 'credit' && !t.undone && isToday(t.createdAt));
  const todayCredit = todayCreditTxns.reduce((s, t) => s + t.amount, 0);
  const todayRepayTxns = store.transactions.filter((t) => t.type === 'payment' && !t.undone && isToday(t.createdAt));
  const todayRepay = todayRepayTxns.reduce((s, t) => s + t.amount, 0);

  const handle = (text: string) => {
    const outcome = runCommand(text, store, voice.lockedLang, voice, () => setInsightsOpen(true));
    if (outcome.needsConfirm) setPending(outcome.needsConfirm);
    else setLast(outcome);
  };

  const onMic = () => {
    if (voiceHook.listening) { voiceHook.stop(); return; }
    voiceHook.start(voice.lockedLang, (txt) => handle(txt));
  };

  const undo = () => {
    if (last?.txnId) { store.undoTxn(last.txnId); setLast({ msg: 'Last action undone.', kind: 'undo' }); }
  };

  return (
    <div className="relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28">
        <p className="text-xs uppercase tracking-wider text-ink-muted mb-1">{dateStr} · {shop.shopName}</p>
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold leading-tight">
          {greeting}, <span className="text-purple-deep">{shop.ownerName.toUpperCase()}</span>
        </h2>

        <div className="flex flex-wrap gap-2 mt-4">
          <Pill tone="ghost" onClick={() => setSearchOpen(true)}><Search size={14} /> Search</Pill>
          <Pill tone="yellow" onClick={() => setInsightsOpen(true)}><Sparkles size={14} /> AI Insights</Pill>
          <Pill tone="purple" onClick={onOpenLedger}><BookOpen size={14} /> Business Ledger</Pill>
        </div>

        <div className="grid gap-3 mt-5 sm:grid-cols-3">
          <SummaryCard icon={<Wallet size={18} />} tone="lavender"
            label="Pending Outstanding" value={fmt(totalOutstanding)} sub={`${followUp} customers to follow up`}
            onArrow={onOpenLedger} />
          <SummaryCard icon={<TrendingUp size={18} />} tone="yellow"
            label="Today's Credit Given" value={fmt(todayCredit)} sub={`${todayCreditTxns.length} entries today`} />
          <SummaryCard icon={<HandCoins size={18} />} tone="purple"
            label="Today's Repayments" value={fmt(todayRepay)} sub={`${todayRepayTxns.length} payments collected`} />
        </div>

        {voiceHook.error && (
          <Card className="mt-4 p-4 flex items-start gap-3 fade-up border-amber-200 bg-amber-50/60">
            <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-800 flex-1">{voiceHook.error.message}</p>
            <button onClick={() => voiceHook.reset()} className="text-amber-600"><X size={16} /></button>
          </Card>
        )}

        {last && (
          <Card className="mt-4 p-4 flex items-center justify-between fade-up">
            <div className="flex items-center gap-3 min-w-0">
              <MicBadge size="sm" />
              <p className="text-sm">{last.msg}</p>
            </div>
            {last.txnId && <button onClick={undo} className="flex items-center gap-1 text-xs font-semibold text-purple-deep bg-lavender px-3 py-1.5 rounded-full shrink-0"><Undo size={12} /> Undo</button>}
          </Card>
        )}

        {(voiceHook.transcript || voiceHook.listening) && (
          <Card className="mt-3 p-4 fade-up">
            <p className="text-[10px] uppercase tracking-wider text-ink-muted mb-1">{voiceHook.listening ? 'Listening…' : 'Live transcript'}</p>
            <p className="text-sm italic">{voiceHook.transcript ? `"${voiceHook.transcript}"` : 'Speak now…'}</p>
          </Card>
        )}
      </div>

      <div className="fixed bottom-20 right-5 z-40 sm:right-8">
        <MicButton active={voiceHook.listening} onClick={onMic} />
      </div>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} store={store} />
      <InsightsModal open={insightsOpen} onClose={() => setInsightsOpen(false)} store={store} />
      <NewCustomerModal open={!!pending} pending={pending} store={store} lang={voice.lockedLang} voice={voice}
        onDone={(o) => { setPending(null); setLast(o); }} onClose={() => setPending(null)} />
    </div>
  );
}

function SummaryCard({ icon, label, value, sub, tone, onArrow }: {
  icon: React.ReactNode; label: string; value: string; sub: string;
  tone: 'lavender' | 'yellow' | 'purple'; onArrow?: () => void;
}) {
  const tones = { lavender: 'bg-lavender/60 text-purple-deep', yellow: 'bg-yellow-pill/70 text-ink', purple: 'bg-purple/10 text-purple-deep' };
  return (
    <Card className="p-4 fade-up" onClick={onArrow}>
      <div className="flex items-center justify-between">
        <span className={`h-9 w-9 rounded-xl grid place-items-center ${tones[tone]}`}>{icon}</span>
        {onArrow && <span className="h-7 w-7 grid place-items-center rounded-lg text-ink-muted"><ArrowUpRight size={16} /></span>}
      </div>
      <p className="mt-3 text-xs text-ink-muted">{label}</p>
      <p className="font-serif text-2xl font-semibold mt-0.5">{value}</p>
      <p className="text-xs text-ink-soft mt-1">{sub}</p>
    </Card>
  );
}

function SearchModal({ open, onClose, store }: { open: boolean; onClose: () => void; store: Store }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    if (!q.trim()) return { customers: [], txns: [], notes: [] };
    const s = q.toLowerCase();
    return {
      customers: store.customers.filter((c) => c.name.toLowerCase().includes(s) || (c.phone || '').includes(s)),
      txns: store.transactions.filter((t) => t.customerName.toLowerCase().includes(s) || (t.note || '').toLowerCase().includes(s)).slice(0, 8),
      notes: store.notes.filter((n) => n.title.toLowerCase().includes(s) || n.content.toLowerCase().includes(s)).slice(0, 5),
    };
  }, [q, store.customers, store.transactions, store.notes]);

  return (
    <Modal open={open} onClose={onClose} title="Search">
      <div className="relative mb-4">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customers, transactions, notes…"
          className="w-full pl-11 pr-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
      </div>
      {!q.trim() && <p className="text-sm text-ink-muted text-center py-6">Start typing to search across your shop.</p>}
      {q.trim() && (
        <div className="space-y-4">
          <Section title="Customers">{results.customers.length ? results.customers.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-2 border-b border-ink/5">
              <span className="text-sm font-medium">{c.name}</span><span className="text-sm text-ink-soft">{fmt(c.outstanding)}</span>
            </div>
          )) : <Empty text="No customers" />}</Section>
          <Section title="Transactions">{results.txns.length ? results.txns.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2 border-b border-ink/5">
              <span className="text-sm">{t.customerName} · <span className="text-ink-muted">{t.type}</span></span><span className="text-sm">{fmt(t.amount)}</span>
            </div>
          )) : <Empty text="No transactions" />}</Section>
          <Section title="Notes">{results.notes.length ? results.notes.map((n) => (
            <div key={n.id} className="py-2 border-b border-ink/5"><p className="text-sm font-medium">{n.title}</p><p className="text-xs text-ink-muted truncate">{n.content}</p></div>
          )) : <Empty text="No notes" />}</Section>
        </div>
      )}
    </Modal>
  );
}

function InsightsModal({ open, onClose, store }: { open: boolean; onClose: () => void; store: Store }) {
  const totalOut = store.customers.reduce((s, c) => s + c.outstanding, 0);
  const topDebt = [...store.customers].filter((c) => c.outstanding > 0).sort((a, b) => b.outstanding - a.outstanding).slice(0, 3);
  const todayCredit = store.transactions.filter((t) => t.type === 'credit' && !t.undone && isToday(t.createdAt)).reduce((s, t) => s + t.amount, 0);
  const todayRepay = store.transactions.filter((t) => t.type === 'payment' && !t.undone && isToday(t.createdAt)).reduce((s, t) => s + t.amount, 0);
  const insights = [
    { t: `Total outstanding across ${store.customers.length} customers is ${fmt(totalOut)}.`, c: 'lavender' },
    { t: topDebt.length ? `Top follow-up: ${topDebt.map((c) => `${c.name} (${fmt(c.outstanding)})`).join(', ')}.` : 'No outstanding credit right now.', c: 'yellow' },
    { t: todayCredit > 0 ? `You've given ${fmt(todayCredit)} in credit today.` : 'No credit given yet today.', c: 'purple' },
    { t: todayRepay > 0 ? `${fmt(todayRepay)} collected in repayments today.` : 'No repayments collected yet today.', c: 'lavender' },
  ];
  return (
    <Modal open={open} onClose={onClose} title="AI Insights">
      <div className="space-y-3">
        {insights.map((i, idx) => (
          <div key={idx} className={`p-4 rounded-xl ${i.c === 'lavender' ? 'bg-lavender/60' : i.c === 'yellow' ? 'bg-yellow-pill/70' : 'bg-purple/10'}`}>
            <div className="flex gap-3">
              <Sparkles size={18} className="text-purple-deep shrink-0 mt-0.5" />
              <p className="text-sm">{i.t}</p>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><p className="text-[10px] uppercase tracking-wider text-ink-muted mb-1">{title}</p>{children}</div>;
}
function Empty({ text }: { text: string }) { return <p className="text-sm text-ink-muted py-2">{text}</p>; }
