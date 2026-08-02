import React from 'react';
import { ShieldCheck, Zap, Server, Settings, Activity, Globe2, Lock } from 'lucide-react';
import { ProxySettings, ProxyNode } from '../types';

interface HeaderProps {
  settings: ProxySettings;
  onOpenSettings: () => void;
  onOpenSpeedTest: () => void;
  activeNode: ProxyNode;
  nodes: ProxyNode[];
  onSelectNode: (nodeId: string) => void;
  isProxyActive: boolean;
  onCloseProxy: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  onOpenSettings,
  onOpenSpeedTest,
  activeNode,
  nodes,
  onSelectNode,
  isProxyActive,
  onCloseProxy,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 px-4 py-3 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Brand logo & tagline */}
        <div className="flex items-center gap-3">
          <button 
            onClick={onCloseProxy} 
            className="flex items-center gap-2.5 group text-left focus:outline-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-all duration-300 transform group-hover:scale-105">
              <Zap className="w-5 h-5 fill-current text-white animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
                  PulseProxy<span className="text-cyan-400">Web</span>
                </span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-full bg-cyan-950/80 text-cyan-400 border border-cyan-800/50 tracking-wider">
                  v2.4 PRO
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Защищенный веб-прокси &amp; обход ограничений
              </p>
            </div>
          </button>
        </div>

        {/* Center: Server node quick switcher */}
        <div className="hidden md:flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-lg p-1">
          <div className="flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-400 border-r border-slate-800">
            <Server className="w-3.5 h-3.5 text-cyan-400" />
            <span>Сервер:</span>
          </div>
          <div className="flex items-center gap-1">
            {nodes.slice(0, 4).map((node) => {
              const isActive = node.id === activeNode.id;
              return (
                <button
                  key={node.id}
                  onClick={() => onSelectNode(node.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'}`} />
                  {node.name.split(' ')[0]}
                  <span className="text-[10px] text-slate-500">({node.pingMs}ms)</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2">
          {/* SSL Status badge */}
          <div className="hidden sm:flex items-center gap-1.5 text-xs bg-emerald-950/50 border border-emerald-800/40 text-emerald-400 px-2.5 py-1.5 rounded-lg">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span className="font-medium">SSL Защита</span>
          </div>

          {/* Speed test launcher */}
          <button
            onClick={onOpenSpeedTest}
            title="Проверить скорость прокси"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-medium transition-colors"
          >
            <Activity className="w-3.5 h-3.5 text-indigo-400" />
            <span className="hidden sm:inline">Пинк &amp; Скорость</span>
          </button>

          {/* Advanced options toggle */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-950/40 transition-all transform active:scale-95"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Настройки</span>
          </button>
        </div>

      </div>
    </header>
  );
};
