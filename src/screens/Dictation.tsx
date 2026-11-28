import { useState } from 'react';
import { Send, Undo, Lightbulb, AlertCircle, X, Play } from 'lucide-react';
import { Card, MicBadge, Pill } from '../components/ui';
import { MicButton } from '../components/MicButton';
import { NewCustomerModal, type PendingConfirm } from '../components/NewCustomerModal';
import type { Store } from '../hooks/useStore';
import { useVoice } from '../hooks/useVoice';
import { runCommand, type RunOutcome } from '../lib/runner';
import type { LangCode } from '../types';

const LANG_LABEL: Record<LangCode, string> = { en: 'English', ta: 'Tamil', hi: 'Hindi' };
const EXAMPLES = [
  'Add a new customer Suresh, phone 9876543210',
  'Karthik, add 50 rupees',
  'Lakshmi paid 100 rupees',
  'Today business summary',
  'Note: order 5kg toor dal tomorrow',
];

export function Dictation({ store }: { store: Store }) {
  const { voice } = store;
  const voiceHook = useVoice();
  const [lang, setLang] = useState<LangCode>(voice.lockedLang);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<RunOutcome | null>(null);
  const [pending, setPending] = useState<PendingConfirm | null>(null);

  const handle = (text: string) => {
    const outcome = runCommand(text, store, lang, voice);
    if (outcome.needsConfirm) setPending(outcome.needsConfirm);
    else setResult(outcome);
  };

  const onMic = () => {
    if (voiceHook.listening) { voiceHook.stop(); return; }
    voiceHook.start(lang, (txt) => handle(txt));
  };

  const onSend = () => {
    if (!typed.trim()) return;
    handle(typed.trim());
    setTyped('');
  };

  const runExample = (ex: string) => { handle(ex); };

  const undo = () => {
    if (result?.txnId) { store.undoTxn(result.txnId); setResult({ msg: 'Last action undone.', kind: 'undo' }); }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-28">
      <h2 className="font-serif text-2xl font-semibold">Voice Dictation</h2>
      <p className="text-xs text-ink-muted mb-4">
        Language Locked: <span className="font-semibold text-purple-deep">{LANG_LABEL[lang]}</span>
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        <Pill tone="ghost" active>Auto-Detect OFF</Pill>
        {(['en', 'ta', 'hi'] as LangCode[]).map((l) => (
          <Pill key={l} tone="lavender" active={lang === l} onClick={() => setLang(l)}>
            {l === 'en' ? 'EN' : l === 'ta' ? 'தமிழ்' : 'हिन्दी'}
          </Pill>
        ))}
      </div>

      <Card className="p-6 text-center mb-5">
        <p className="font-serif text-lg font-semibold">Speak naturally — Tamil, Hindi, or English</p>
        <p className="text-sm text-ink-soft mt-1">Tap the microphone to record credit, payments, customers, or quick notes.</p>
        <div className="my-6 flex justify-center">
          <MicButton size="lg" active={voiceHook.listening} onClick={onMic} />
        </div>
        {(voiceHook.transcript || voiceHook.listening) && (
          <div className="mt-2 p-4 rounded-xl bg-lavender/50 fade-up text-left">
            <p className="text-[10px] uppercase tracking-wider text-ink-muted mb-1">{voiceHook.listening ? 'Listening…' : 'You said'}</p>
            <p className="text-sm italic">{voiceHook.transcript ? `"${voiceHook.transcript}"` : 'Speak now…'}</p>
          </div>
        )}
        {voiceHook.error && (
          <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-left fade-up">
            <AlertCircle size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 flex-1">{voiceHook.error.message}</p>
            <button onClick={() => voiceHook.reset()} className="text-amber-600 shrink-0"><X size={14} /></button>
          </div>
        )}
        {!voiceHook.supported && !voiceHook.error && (
          <p className="text-xs text-amber-600 mt-3">Voice input isn't available in this browser — use the typed command bar below.</p>
        )}
      </Card>

      <div className="flex gap-2 mb-5">
        <input value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onSend()}
          placeholder="Or type a command, e.g. 'Add 20...'"
          className="flex-1 px-4 py-3.5 rounded-xl bg-white border border-ink/[0.06] outline-none focus:border-purple/40 text-sm" />
        <button onClick={onSend} className="h-[46px] w-[46px] grid place-items-center rounded-xl bg-gradient-to-br from-purple to-purple-deep text-white shrink-0">
          <Send size={18} />
        </button>
      </div>

      {result && (
        <Card className="p-4 flex items-center justify-between fade-up mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <MicBadge size="sm" />
            <p className="text-sm">{result.msg}</p>
          </div>
          {result.txnId && <button onClick={undo} className="flex items-center gap-1 text-xs font-semibold text-purple-deep bg-lavender px-3 py-1.5 rounded-full shrink-0"><Undo size={12} /> Undo</button>}
        </Card>
      )}

      <Card className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb size={16} className="text-yellow-600" />
          <p className="text-xs uppercase tracking-wider text-ink-muted">Try saying or tap to run</p>
        </div>
        <div className="space-y-2">
          {EXAMPLES.map((ex) => (
            <button key={ex} onClick={() => runExample(ex)} className="w-full text-left p-3 rounded-xl bg-ivory hover:bg-lavender/40 transition text-sm flex items-center justify-between gap-2">
              <span>"{ex}"</span>
              <span className="h-7 w-7 grid place-items-center rounded-full bg-purple/10 text-purple-deep shrink-0"><Play size={12} /></span>
            </button>
          ))}
        </div>
      </Card>

      <NewCustomerModal open={!!pending} pending={pending} store={store} lang={lang} voice={voice}
        onDone={(o) => { setPending(null); setResult(o); }} onClose={() => setPending(null)} />
    </div>
  );
}
