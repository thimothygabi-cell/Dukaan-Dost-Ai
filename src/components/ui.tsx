import { Mic } from 'lucide-react';

export function MicBadge({ size = 'md', pulse = false }: { size?: 'sm' | 'md' | 'lg' | 'xl'; pulse?: boolean }) {
  const sizes = { sm: 'h-8 w-8', md: 'h-11 w-11', lg: 'h-14 w-14', xl: 'h-20 w-20' };
  const icon = { sm: 16, md: 20, lg: 26, xl: 36 };
  return (
    <div className={`${sizes[size]} rounded-2xl bg-gradient-to-br from-purple to-purple-deep text-white grid place-items-center shadow-pop ${pulse ? 'mic-pulse' : ''}`}>
      <Mic size={icon[size]} strokeWidth={2.2} />
    </div>
  );
}

export function Pill({ children, active, onClick, tone = 'lavender', className = '' }: {
  children: React.ReactNode; active?: boolean; onClick?: () => void;
  tone?: 'lavender' | 'yellow' | 'purple' | 'ghost'; className?: string;
}) {
  const tones = {
    lavender: active ? 'bg-lavender-deep text-purple-deep border-purple/30' : 'bg-lavender/60 text-purple-deep border-transparent hover:bg-lavender',
    yellow: active ? 'bg-yellow-deep text-ink border-yellow-deep' : 'bg-yellow-pill/70 text-ink border-transparent hover:bg-yellow-deep',
    purple: active ? 'bg-purple text-white border-purple' : 'bg-white text-purple-deep border-purple/20 hover:bg-lavender',
    ghost: active ? 'bg-ink/5 text-ink border-ink/10' : 'bg-transparent text-ink-soft border-transparent hover:bg-ink/5',
  };
  return (
    <button onClick={onClick} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${tones[tone]} ${className}`}>
      {children}
    </button>
  );
}

export function Card({ children, className = '', onClick }: { children: React.ReactNode; className?: string; onClick?: () => void }) {
  return (
    <div onClick={onClick} className={`bg-white rounded-2xl border border-ink/[0.06] shadow-card ${onClick ? 'cursor-pointer hover:border-purple/20 transition' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-purple' : 'bg-ink/15'}`}>
      <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-[1.4rem]' : 'left-0.5'}`} />
    </button>
  );
}

export function Modal({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: React.ReactNode; title?: string }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-sm backdrop-in" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-ivory rounded-2xl shadow-pop sheet-up">
        {title && (
          <div className="sticky top-0 bg-ivory/95 backdrop-blur px-5 py-4 border-b border-ink/5 flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold">{title}</h3>
            <button onClick={onClose} className="h-8 w-8 grid place-items-center rounded-full hover:bg-ink/5 text-ink-soft">✕</button>
          </div>
        )}
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, subtitle, action }: { icon: React.ReactNode; title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <Card className="p-8 text-center fade-up">
      <div className="mx-auto mb-4 h-16 w-16 grid place-items-center rounded-2xl bg-lavender/60 text-purple">{icon}</div>
      <h3 className="font-serif text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-ink-muted max-w-sm mx-auto mb-4">{subtitle}</p>
      {action}
    </Card>
  );
}
