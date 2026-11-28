import { useEffect, useState } from 'react';
import { useStore } from './hooks/useStore';
import { Login } from './components/Login';
import { TopShopHeader, BottomNav, type TabId } from './components/Chrome';
import { Notetaker } from './screens/Notetaker';
import { Dictation } from './screens/Dictation';
import { MyVoice } from './screens/MyVoice';
import { Scratchpad } from './screens/Scratchpad';
import { Ledger } from './screens/Ledger';

export default function App() {
  const store = useStore();
  const [tab, setTab] = useState<TabId>('notetaker');
  const [ledger, setLedger] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!store.auth) return;
      if (e.altKey && e.key === '1') setTab('notetaker');
      if (e.altKey && e.key === '2') setTab('dictation');
      if (e.altKey && e.key === '3') setTab('voice');
      if (e.altKey && e.key === '4') setTab('scratchpad');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [store.auth]);

  if (!store.auth) {
    return <Login onAuth={(u) => { store.setAuth(u); store.setShop({ ...store.shop, email: u.email, shopName: u.shopName, ownerName: u.ownerName }); }} remember={store.remember} setRemember={store.setRemember} />;
  }

  if (ledger) {
    return <Ledger store={store} onBack={() => setLedger(false)} />;
  }

  return (
    <div className="min-h-screen bg-ivory flex flex-col">
      <TopShopHeader shop={store.shop} onLogout={() => store.setAuth(null)} />
      <main className="flex-1">
        {tab === 'notetaker' && <Notetaker store={store} onOpenLedger={() => setLedger(true)} />}
        {tab === 'dictation' && <Dictation store={store} />}
        {tab === 'voice' && <MyVoice store={store} onLogout={() => store.setAuth(null)} />}
        {tab === 'scratchpad' && <Scratchpad store={store} />}
      </main>
      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
