import { useCallback, useEffect, useRef, useState } from 'react';
import type { LangCode } from '../types';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: { length: number; [i: number]: { 0: { transcript: string }; isFinal: boolean } };
}

interface SpeechRecognitionErrorLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives?: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: SpeechRecognitionErrorLike) => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition?: { new (): SpeechRecognitionLike };
    webkitSpeechRecognition?: { new (): SpeechRecognitionLike };
  }
}

const LANG_MAP: Record<LangCode, string> = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN' };

export interface VoiceError {
  type: 'not-allowed' | 'no-speech' | 'network' | 'unsupported' | 'audio-capture' | 'service-not-allowed' | 'unknown';
  message: string;
}

export function useVoice() {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState<VoiceError | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef('');
  const onFinalRef = useRef<((text: string) => void) | null>(null);

  useEffect(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) setSupported(false);
    return () => { try { recRef.current?.abort?.(); } catch {} };
  }, []);

  const mapError = (err: string): VoiceError => {
    switch (err) {
      case 'not-allowed':
      case 'service-not-allowed':
        return { type: 'not-allowed', message: 'Microphone access was blocked. Please allow microphone permission in your browser settings and try again.' };
      case 'no-speech':
        return { type: 'no-speech', message: 'No speech was detected. Try speaking again, or use the typed command bar below.' };
      case 'network':
        return { type: 'network', message: 'Network error during speech recognition. Check your connection and try again.' };
      case 'audio-capture':
        return { type: 'audio-capture', message: 'No microphone was found on this device. Use the typed command bar instead.' };
      case 'aborted':
        return { type: 'unknown', message: '' };
      default:
        return { type: 'unknown', message: 'Speech recognition had an issue. Try again, or use the typed command bar.' };
    }
  };

  const start = useCallback((lang: LangCode, onFinal?: (text: string) => void) => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      setError({ type: 'unsupported', message: 'Voice input is not supported in this browser. Use the typed command bar to run any command.' });
      return;
    }
    setError(null);
    setTranscript('');
    setInterim('');
    finalRef.current = '';
    onFinalRef.current = onFinal ?? null;
    try { recRef.current?.abort?.(); } catch {}
    const rec = new Ctor();
    rec.lang = LANG_MAP[lang] || 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => {
      let interimText = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalRef.current += r[0].transcript;
        else interimText += r[0].transcript;
      }
      const combined = (finalRef.current + ' ' + interimText).trim();
      setTranscript(combined);
      setInterim(interimText.trim());
    };
    rec.onerror = (e) => {
      const mapped = mapError(e.error);
      if (mapped.message) setError(mapped);
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
      const final = finalRef.current.trim();
      if (final && onFinalRef.current) {
        onFinalRef.current(final);
      } else if (!final && !error) {
        setError({ type: 'no-speech', message: 'No speech was detected. Try speaking again, or use the typed command bar below.' });
      }
    };
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch (err) {
      setListening(false);
      setError({ type: 'unknown', message: 'Could not start the microphone. Please try again.' });
    }
  }, [error]);

  const stop = useCallback(() => {
    try { recRef.current?.stop?.(); } catch {}
    setListening(false);
  }, []);

  const reset = useCallback(() => { setTranscript(''); setInterim(''); setError(null); }, []);

  return { listening, transcript, interim, supported, error, start, stop, reset };
}
