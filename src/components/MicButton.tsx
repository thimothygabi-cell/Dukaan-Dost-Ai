import { Mic, Square } from 'lucide-react';

export function MicButton({ active, onClick, size = 'md' }: { active: boolean; onClick: () => void; size?: 'md' | 'lg' }) {
  const dims = size === 'lg' ? 'h-24 w-24' : 'h-16 w-16';
  const icon = size === 'lg' ? 36 : 26;
  return (
    <button onClick={onClick} aria-label={active ? 'Stop recording' : 'Start recording'}
      className={`${dims} rounded-full grid place-items-center text-white shadow-pop transition ${active ? 'bg-red-500 mic-pulse' : 'bg-gradient-to-br from-purple to-purple-deep hover:scale-105'}`}>
      {active ? <Square size={icon} fill="currentColor" /> : <Mic size={icon} strokeWidth={2.2} />}
    </button>
  );
}
