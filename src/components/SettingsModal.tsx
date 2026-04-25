import { useState } from 'react';
import { X, Key, Eye, EyeOff, Save } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';

interface Props {
  onClose: () => void;
}

export default function SettingsModal({ onClose }: Props) {
  const { anthropicKey, openaiKey, setAnthropicKey, setOpenaiKey } = useSettingsStore();
  const [ant, setAnt] = useState(anthropicKey);
  const [oai, setOai] = useState(openaiKey);
  const [showAnt, setShowAnt] = useState(false);
  const [showOai, setShowOai] = useState(false);

  const save = () => {
    setAnthropicKey(ant.trim());
    setOpenaiKey(oai.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-white rounded-xl shadow-2xl w-[420px] overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 bg-gray-50 border-b border-gray-200">
          <Key size={18} className="text-indigo-500" />
          <span className="font-semibold text-gray-800 flex-1">Impostazioni AI</span>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5">
          {/* Anthropic */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Claude API Key <span className="font-normal text-gray-400">(Anthropic — per testo)</span>
            </label>
            <div className="relative">
              <input
                type={showAnt ? 'text' : 'password'}
                value={ant}
                onChange={e => setAnt(e.target.value)}
                placeholder="sk-ant-api03-..."
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2.5 pr-9 focus:outline-none focus:ring-2 focus:ring-indigo-400 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowAnt(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showAnt ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1">
              Ottieni la chiave su <span className="font-mono">console.anthropic.com</span>
            </p>
          </div>

          {/* OpenAI */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              OpenAI API Key <span className="font-normal text-gray-400">(gpt-image-1 — per immagini)</span>
            </label>
            <div className="relative">
              <input
                type={showOai ? 'text' : 'password'}
                value={oai}
                onChange={e => setOai(e.target.value)}
                placeholder="sk-..."
                className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2.5 pr-9 focus:outline-none focus:ring-2 focus:ring-indigo-400 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowOai(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showOai ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <p className="text-[10px] text-gray-400 mt-1">
              Ottieni la chiave su <span className="font-mono">platform.openai.com</span>
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 text-[10px] text-amber-700 leading-relaxed">
            🔒 Le chiavi sono salvate solo nel browser (localStorage). Non vengono mai inviate a server esterni.
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
          >
            Annulla
          </button>
          <button
            onClick={save}
            className="flex items-center gap-1.5 px-4 py-2 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-semibold"
          >
            <Save size={13} />
            Salva
          </button>
        </div>
      </div>
    </div>
  );
}
