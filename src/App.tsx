import { useState } from 'react';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import PageEditor from './components/PageEditor';
import TOCPanel from './components/TOCPanel';
import BookPreview from './components/BookPreview';
import SettingsModal from './components/SettingsModal';

export default function App() {
  const [showPreview, setShowPreview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="h-screen flex flex-col bg-slate-100 overflow-hidden">
      <Header
        onPreview={() => setShowPreview(true)}
        onSettings={() => setShowSettings(true)}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <PageEditor />
        <TOCPanel />
      </div>

      {showPreview  && <BookPreview    onClose={() => setShowPreview(false)} />}
      {showSettings && <SettingsModal  onClose={() => setShowSettings(false)} />}
    </div>
  );
}
