import React from 'react';
import { X, Sliders, Server, Shield, KeyRound, Cookie, FileCode2, Smartphone } from 'lucide-react';
import { ProxySettings, ProxyNode } from '../types';

interface ProxySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ProxySettings;
  onUpdateSettings: (newSettings: Partial<ProxySettings>) => void;
  nodes: ProxyNode[];
  activeNode: ProxyNode;
  onSelectNode: (nodeId: string) => void;
}

export const ProxySettingsModal: React.FC<ProxySettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  nodes,
  activeNode,
  onSelectNode,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5 text-cyan-400 font-bold text-xl">
            <Sliders className="w-5 h-5" />
            <span>Параметры PulseProxyWeb</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content options */}
        <div className="space-y-5 text-sm">
          
          {/* Server Region Node */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-slate-200 font-semibold">
              <Server className="w-4 h-4 text-cyan-400" />
              <span>Серверный Нод Прокси</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {nodes.map((node) => {
                const isSelected = node.id === activeNode.id;
                return (
                  <button
                    key={node.id}
                    onClick={() => onSelectNode(node.id)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-cyan-950/60 border-cyan-500/80 text-white ring-1 ring-cyan-500/40 shadow-lg'
                        : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between font-medium">
                      <span>{node.name}</span>
                      <span className="text-[10px] text-cyan-400">{node.pingMs}ms</span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1 flex justify-between">
                      <span>IP: {node.ip}</span>
                      <span>{node.loadPercentage}% заповн.</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* URL Encoding mode */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-slate-200 font-semibold">
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span>Шифрование URL-адреса</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'raw', name: 'Стандарт (Raw)', desc: 'Стандартный URL' },
                { id: 'b64', name: 'Base64', desc: 'Маскировка адреса' },
                { id: 'hex', name: 'HEX Шифр', desc: 'Макс. приватность' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => onUpdateSettings({ encodeUrlType: item.id as any })}
                  className={`p-2.5 rounded-xl border text-left transition-all ${
                    settings.encodeUrlType === item.id
                      ? 'bg-amber-950/40 border-amber-500/80 text-white'
                      : 'bg-slate-950/80 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-semibold text-xs text-amber-300">{item.name}</div>
                  <div className="text-[10px] text-slate-500">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* User Agent Selector */}
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-slate-200 font-semibold">
              <Smartphone className="w-4 h-4 text-indigo-400" />
              <span>User-Agent (Идентификатор браузера)</span>
            </label>
            <select
              value={settings.userAgent}
              onChange={(e) => onUpdateSettings({ userAgent: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500 text-xs"
            >
              <option value="desktop_chrome">Chrome 124 (Windows Desktop)</option>
              <option value="desktop_firefox">Firefox 125 (Windows Desktop)</option>
              <option value="mobile_iphone">Safari (iPhone iOS 17)</option>
              <option value="mobile_android">Chrome (Android 14)</option>
            </select>
          </div>

          {/* Feature Toggles */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            
            {/* Allow Cookies */}
            <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-slate-200 block">Разрешить Cookies</span>
                <span className="text-[10px] text-slate-500 block">Сохранять сессии сайтов</span>
              </div>
              <input
                type="checkbox"
                checked={settings.allowCookies}
                onChange={(e) => onUpdateSettings({ allowCookies: e.target.checked })}
                className="w-4 h-4 accent-cyan-500 cursor-pointer"
              />
            </div>

            {/* Strip Scripts */}
            <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
              <div className="space-y-0.5">
                <span className="text-xs font-semibold text-slate-200 block">Отключать скрипты</span>
                <span className="text-[10px] text-slate-500 block">Блокировать JS на сайтах</span>
              </div>
              <input
                type="checkbox"
                checked={settings.stripScripts}
                onChange={(e) => onUpdateSettings({ stripScripts: e.target.checked })}
                className="w-4 h-4 accent-cyan-500 cursor-pointer"
              />
            </div>

          </div>

        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-800 pt-4">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-cyan-950/50 transition-all"
          >
            Сохранить и закрыть
          </button>
        </div>

      </div>
    </div>
  );
};
