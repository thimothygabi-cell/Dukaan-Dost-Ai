import { Store, LogOut } from 'lucide-react';
import { MicBadge } from './ui';
import type { ShopProfile } from '../types';

export function TopShopHeader({ shop, onLogout }: { shop: ShopProfile; onLogout: () => void }) {
  const subtitle = `${shop.shopName.toUpperCase().replace(/\s/g, ' · ')} · ${shop.currency.replace(/\s/g, '')}`;
  return (
    <header className="sticky top-0 z-30 bg-ivory/95 backdrop-blur border-b border-ink/[0.05]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <MicBadge size="md" />
          <div className="min-w-0">
            <h1 className="font-semibold text-[15px] truncate leading-tight">{shop.shopName}</h1>
            <p className="text-[10px] uppercase tracking-wider text-ink-muted truncate">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 bg-yellow-pill/70 text-ink text-xs font-medium px-3 py-1.5 rounded-full">
            <Store size={14} /> {shop.shopType.split(' / ')[0]}
          </span>
          <button onClick={onLogout} aria-label="Logout" className="h-9 w-9 grid place-items-center rounded-xl bg-white border border-ink/[0.06] text-ink-soft hover:bg-lavender hover:text-purple-deep transition">
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </header>
  );
}

export type TabId = 'notetaker' | 'dictation' | 'voice' | 'scratchpad';

export function BottomNav({ active, onChange }: { active: TabId; onChange: (t: TabId) => void }) {
  const tabs: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'notetaker', label: 'Notetaker', icon: <NoteIcon /> },
    { id: 'dictation', label: 'Dictation', icon: <MicIcon /> },
    { id: 'voice', label: 'My Voice', icon: <WaveIcon /> },
    { id: 'scratchpad', label: 'Scratchpad', icon: <BookIcon /> },
  ];
  return (
    <nav className="sticky bottom-0 z-30 bg-white/95 backdrop-blur border-t border-ink/[0.06] pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-5xl mx-auto grid grid-cols-4">
        {tabs.map((t) => {
          const on = active === t.id;
          return (
            <button key={t.id} onClick={() => onChange(t.id)} className="relative flex flex-col items-center gap-1 py-2.5 pt-3">
              <span className={`grid place-items-center h-8 w-12 rounded-full transition ${on ? 'bg-lavender text-purple-deep' : 'text-ink-muted'}`}>
                {t.icon}
              </span>
              <span className={`text-[10px] font-medium ${on ? 'text-purple-deep' : 'text-ink-muted'}`}>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

const NoteIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>);
const MicIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 19v3"/></svg>);
const WaveIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h2M6 8v8M10 4v16M14 8v8M18 10v4M22 12h0"/></svg>);
const BookIcon = () => (<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>);
