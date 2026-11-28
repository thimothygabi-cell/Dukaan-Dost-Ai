import { useState } from 'react';
import { ArrowLeft, Plus, Trash2, UserPlus, AlertTriangle } from 'lucide-react';
import { Card, Modal, Pill } from '../components/ui';
import type { Store } from '../hooks/useStore';
import type { Customer } from '../types';

const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const time = (t: number) => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export function Ledger({ store, onBack }: { store: Store; onBack: () => void }) {
  const [filter, setFilter] = useState<'all' | 'credit' | 'payment'>('all');
  const [addEntryOpen, setAddEntryOpen] = useState(false);
  const [addCustOpen, setAddCustOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);

  const [entryName, setEntryName] = useState('');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryType, setEntryType] = useState<'credit' | 'payment'>('credit');

  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custBalance, setCustBalance] = useState('');

  const txns = store.transactions.filter((t) => !t.undone && (filter === 'all' || t.type === filter));
  const totalOut = store.customers.reduce((s, c) => s + c.outstanding, 0);

  const submitEntry = () => {
    const amt = parseFloat(entryAmount);
    if (!entryName.trim() || !amt) return;
    if (entryType === 'credit') store.addCredit(entryName.trim(), amt);
    else store.addPayment(entryName.trim(), amt);
    setAddEntryOpen(false); setEntryName(''); setEntryAmount(''); setEntryType('credit');
  };

  const submitCustomer = () => {
    if (!custName.trim()) return;
    const balance = parseFloat(custBalance) || 0;
    store.addCustomer(custName.trim(), custPhone.trim() || undefined, balance);
    setCustName(''); setCustPhone(''); setCustBalance('');
    setAddCustOpen(false);
  };

  const confirmDelete = () => {
    if (deleteTarget) store.removeCustomer(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="min-h-screen bg-ivory">
      <header className="sticky top-0 z-20 bg-ivory/95 backdrop-blur border-b border-ink/[0.05]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3">
          <button onClick={onBack} className="h-9 w-9 grid place-items-center rounded-xl bg-white border border-ink/[0.06]"><ArrowLeft size={18} /></button>
          <div className="flex-1"><h1 className="font-serif text-lg font-semibold">Business Ledger</h1><p className="text-xs text-ink-muted">{store.customers.length} customers · {fmt(totalOut)} outstanding</p></div>
          <button onClick={() => setAddCustOpen(true)} className="h-9 px-3 grid place-items-center gap-1.5 rounded-xl bg-purple text-white text-sm font-medium flex"><UserPlus size={16} /> <span className="hidden sm:inline">Customer</span></button>
          <button onClick={() => setAddEntryOpen(true)} className="h-9 w-9 grid place-items-center rounded-xl bg-lavender-deep text-purple-deep"><Plus size={18} /></button>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5">
        <div className="flex gap-2 mb-4">
          {(['all', 'credit', 'payment'] as const).map((f) => (
            <Pill key={f} active={filter === f} onClick={() => setFilter(f)} tone="lavender">
              {f === 'all' ? 'All' : f === 'credit' ? 'Credit (Udhar)' : 'Repayments'}
            </Pill>
          ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <h2 className="text-xs uppercase tracking-wider text-ink-muted mb-2">Customers</h2>
            <div className="space-y-2">
              {store.customers.map((c) => (
                <Card key={c.id} className="p-3.5 flex items-center gap-3">
                  <span className="h-10 w-10 rounded-xl bg-lavender text-purple-deep grid place-items-center font-semibold">{c.name[0]}</span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{c.name}</p>
                    <p className="text-xs text-ink-muted">{c.phone || 'No phone'}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold text-sm ${c.outstanding > 0 ? 'text-red-500' : 'text-emerald-600'}`}>{fmt(c.outstanding)}</p>
                    <p className="text-[10px] text-ink-muted">{c.outstanding > 0 ? 'outstanding' : 'clear'}</p>
                  </div>
                  <button onClick={() => setDeleteTarget(c)} aria-label={`Remove ${c.name}`} className="h-8 w-8 grid place-items-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-500 transition shrink-0">
                    <Trash2 size={15} />
                  </button>
                </Card>
              ))}
              {store.customers.length === 0 && (
                <Card className="p-6 text-center">
                  <p className="text-sm text-ink-muted mb-3">No customers yet. Add one to start tracking credit.</p>
                  <button onClick={() => setAddCustOpen(true)} className="px-4 py-2.5 rounded-xl bg-purple text-white font-semibold text-sm inline-flex items-center gap-1.5"><UserPlus size={15} /> Add Customer</button>
                </Card>
              )}
            </div>
          </div>

          <div>
            <h2 className="text-xs uppercase tracking-wider text-ink-muted mb-2">Transactions</h2>
            <div className="space-y-2">
              {txns.map((t) => (
                <Card key={t.id} className="p-3.5 flex items-center gap-3">
                  <span className={`h-10 w-10 rounded-xl grid place-items-center ${t.type === 'credit' ? 'bg-yellow-pill/70 text-ink' : 'bg-emerald-100 text-emerald-700'}`}>
                    {t.type === 'credit' ? '+' : '−'}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{t.customerName}</p>
                    <p className="text-xs text-ink-muted">{t.note} · {time(t.createdAt)}</p>
                  </div>
                  <p className={`font-semibold text-sm ${t.type === 'credit' ? 'text-ink' : 'text-emerald-600'}`}>{t.type === 'credit' ? '+' : '−'}{fmt(t.amount)}</p>
                </Card>
              ))}
              {txns.length === 0 && <Card className="p-6 text-center text-sm text-ink-muted">No transactions yet.</Card>}
            </div>
          </div>
        </div>
      </div>

      <Modal open={addEntryOpen} onClose={() => setAddEntryOpen(false)} title="Add Entry">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 p-1 bg-ivory rounded-xl">
            {(['credit', 'payment'] as const).map((t) => (
              <button key={t} onClick={() => setEntryType(t)} className={`py-2.5 rounded-lg text-sm font-semibold ${entryType === t ? 'bg-white text-purple-deep shadow-sm' : 'text-ink-muted'}`}>
                {t === 'credit' ? 'Credit (Udhar)' : 'Repayment'}
              </button>
            ))}
          </div>
          <input value={entryName} onChange={(e) => setEntryName(e.target.value)} placeholder="Customer name"
            className="w-full px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          <input value={entryAmount} onChange={(e) => setEntryAmount(e.target.value)} placeholder="Amount in ₹" inputMode="decimal"
            className="w-full px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          <button onClick={submitEntry} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold">Add {entryType === 'credit' ? 'Credit' : 'Payment'}</button>
        </div>
      </Modal>

      <Modal open={addCustOpen} onClose={() => setAddCustOpen(false)} title="Add Customer">
        <div className="space-y-3">
          <div>
            <label className="text-xs text-ink-muted">Name</label>
            <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Customer name"
              className="w-full mt-1 px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          </div>
          <div>
            <label className="text-xs text-ink-muted">Mobile Number (optional)</label>
            <input value={custPhone} onChange={(e) => setCustPhone(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="e.g. 9876543210" inputMode="numeric"
              className="w-full mt-1 px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          </div>
          <div>
            <label className="text-xs text-ink-muted">Opening Balance (optional)</label>
            <input value={custBalance} onChange={(e) => setCustBalance(e.target.value)} placeholder="e.g. 0" inputMode="decimal"
              className="w-full mt-1 px-4 py-3 rounded-xl bg-ivory border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
          </div>
          <button onClick={submitCustomer} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold">Add Customer</button>
        </div>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Remove Customer">
        <div className="text-center mb-5">
          <div className="mx-auto mb-3 h-14 w-14 rounded-2xl bg-red-50 text-red-500 grid place-items-center">
            <AlertTriangle size={26} />
          </div>
          <p className="font-serif text-lg font-semibold">Remove {deleteTarget?.name}?</p>
          <p className="text-sm text-ink-soft mt-1">This will delete {deleteTarget?.name} and all their ledger entries. This cannot be undone.</p>
          {deleteTarget && deleteTarget.outstanding > 0 && (
            <p className="text-xs text-red-500 mt-2">Outstanding balance: {fmt(deleteTarget.outstanding)}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={() => setDeleteTarget(null)} className="flex-1 py-3 rounded-xl bg-white border border-ink/10 text-ink font-semibold text-sm">Cancel</button>
          <button onClick={confirmDelete} className="flex-1 py-3 rounded-xl bg-red-500 text-white font-semibold text-sm">Remove</button>
        </div>
      </Modal>
    </div>
  );
}
