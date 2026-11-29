import React, { useEffect } from 'react';
import { ChatView } from './components/ChatView';
import { OcrModal } from './components/OcrModal';
import { ParametersDrawer } from './components/ParametersDrawer';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { useAppStore } from './store/useAppStore';

export const App: React.FC = () => {
  const { hydrated, init } = useAppStore();

  useEffect(() => {
    init();
  }, [init]);

  if (!hydrated) {
    return (
      <div className="flex h-full items-center justify-center text-sm" style={{background:'var(--app-bg)',color:'var(--app-muted)'}}>
        Loading Hack Club AI Studio...
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden text-slate-100" style={{background:'var(--app-bg)'}}>
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0 h-full">
        <TopBar />
        <div className="flex flex-1 min-h-0">
          <ChatView />
          <ParametersDrawer />
        </div>
      </div>
      <SettingsModal />
      <OcrModal />
    </div>
  );
};

export default App;
