import { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, User, Check } from 'lucide-react';
import { MicBadge } from './ui';
import type { AuthUser } from '../types';

export function Login({ onAuth, remember, setRemember }: { onAuth: (u: AuthUser) => void; remember: boolean; setRemember: (v: boolean) => void }) {
  const [mode, setMode] = useState<'login' | 'create'>('login');
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !password.trim()) { setErr('Please enter your email/phone and password.'); return; }
    const email = id.includes('@') ? id.trim() : `${id.trim()}@dukaan.local`;
    const owner = ownerName.trim() || (email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1));
    const shop = shopName.trim() || `${owner}'s Shop`;
    onAuth({ email, shopName: shop, ownerName: owner });
  };

  return (
    <div className="min-h-screen bg-ivory flex flex-col">
      <div className="flex-1 flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-md fade-up">
          <div className="flex flex-col items-center text-center mb-7">
            <MicBadge size="xl" />
            <h1 className="mt-5 font-serif text-3xl font-semibold tracking-tight">Dukaan Dost AI</h1>
            <p className="mt-2 text-sm text-ink-soft max-w-xs leading-relaxed">
              Just speak in Tamil, Hindi, or English. Your shop notes, credit, and balances stay organized.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-ink/[0.06] shadow-card p-5">
            <div className="grid grid-cols-2 gap-1 p-1 bg-ivory rounded-xl mb-5">
              {(['login', 'create'] as const).map((m) => (
                <button key={m} onClick={() => { setMode(m); setErr(''); }}
                  className={`py-2.5 rounded-lg text-sm font-semibold transition ${mode === m ? 'bg-white text-purple-deep shadow-sm' : 'text-ink-muted'}`}>
                  {m === 'login' ? 'Login' : 'Create Account'}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="space-y-3.5">
              <Field icon={<Mail size={18} />} >
                <input value={id} onChange={(e) => setId(e.target.value)} placeholder="shop@example.com or 9876543210"
                  className="w-full bg-transparent outline-none text-sm py-3 pl-11 pr-3 rounded-xl bg-ivory border border-ink/[0.06] focus:border-purple/40" />
              </Field>
              {mode === 'create' && (
                <>
                  <Field icon={<User size={18} />}>
                    <input value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Your name (e.g. Botrix)"
                      className="w-full bg-transparent outline-none text-sm py-3 pl-11 pr-3 rounded-xl bg-ivory border border-ink/[0.06] focus:border-purple/40" />
                  </Field>
                  <Field icon={<User size={18} />}>
                    <input value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="Shop name (e.g. Botrix store)"
                      className="w-full bg-transparent outline-none text-sm py-3 pl-11 pr-3 rounded-xl bg-ivory border border-ink/[0.06] focus:border-purple/40" />
                  </Field>
                </>
              )}
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"><Lock size={18} /></span>
                <input type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password"
                  className="w-full outline-none text-sm py-3 pl-11 pr-11 rounded-xl bg-ivory border border-ink/[0.06] focus:border-purple/40" />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted">
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="flex items-center justify-between text-sm">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <span className={`h-4 w-4 rounded border grid place-items-center ${remember ? 'bg-purple border-purple text-white' : 'border-ink/20'}`}>
                    {remember && <Check size={12} strokeWidth={3} />}
                  </span>
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="hidden" />
                  <span className="text-ink-soft">Remember me</span>
                </label>
                <button type="button" onClick={() => setErr('Password reset is not available in this demo. Use the Login or Create Account form to continue.')} className="text-purple-deep font-medium">Forgot password?</button>
              </div>

              {err && <p className="text-xs text-red-500">{err}</p>}

              <button type="submit" className="w-full py-3.5 rounded-xl bg-gradient-to-r from-purple to-purple-deep text-white font-semibold shadow-pop hover:opacity-95 transition">
                {mode === 'login' ? 'Login' : 'Create Account'}
              </button>
            </form>
          </div>

          <p className="text-center text-sm text-ink-soft mt-5">
            {mode === 'login' ? (
              <>New to Dukaan Dost? <button onClick={() => setMode('create')} className="text-purple-deep font-semibold">Create account</button></>
            ) : (
              <>Already have an account? <button onClick={() => setMode('login')} className="text-purple-deep font-semibold">Login</button></>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-3 text-ink-muted">{icon}</span>
      {children}
    </div>
  );
}


