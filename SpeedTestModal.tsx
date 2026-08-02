import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, 
  Globe, 
  Lock, 
  ShieldAlert, 
  Sliders, 
  Sparkles, 
  Clipboard, 
  CheckCircle2, 
  Server,
  KeyRound,
  EyeOff,
  Cookie,
  FileCode2,
  RefreshCw
} from 'lucide-react';
import { ProxySettings, ProxyNode, SiteCheckResult } from '../types';

interface UrlInputSectionProps {
  onLaunchProxy: (url: string) => void;
  settings: ProxySettings;
  onUpdateSettings: (newSettings: Partial<ProxySettings>) => void;
  nodes: ProxyNode[];
  activeNode: ProxyNode;
  onSelectNode: (nodeId: string) => void;
}

export const UrlInputSection: React.FC<UrlInputSectionProps> = ({
  onLaunchProxy,
  settings,
  onUpdateSettings,
  nodes,
  activeNode,
  onSelectNode,
}) => {
  const [url, setUrl] = useState('');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [siteCheck, setSiteCheck] = useState<SiteCheckResult | null>(null);
  const [isCheckingSite, setIsCheckingSite] = useState(false);
  const [pasteSuccess, setPasteSuccess] = useState(false);

  // Quick sample URLs for 1-click launch
  const sampleUrls = [
    { label: 'Wikipedia', url: 'https://wikipedia.org' },
    { label: 'DuckDuckGo', url: 'https://duckduckgo.com' },
    { label: 'Reddit', url: 'https://reddit.com' },
    { label: 'HackerNews', url: 'https://news.ycombinator.com' },
    { label: 'GitHub', url: 'https://github.com' },
  ];

  // Debounced site availability checker
  useEffect(() => {
    if (!url || url.length < 4 || !url.includes('.')) {
      setSiteCheck(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingSite(true);
      try {
        const res = await fetch(`/api/proxy/check-site?url=${encodeURIComponent(url)}`);
        const data = await res.json();
        setSiteCheck(data);
      } catch {
        setSiteCheck(null);
      } finally {
        setIsCheckingSite(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [url]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    onLaunchProxy(url);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text);
        setPasteSuccess(true);
        setTimeout(() => setPasteSuccess(false), 2000);
      }
    } catch {
      // Clipboard access denied
    }
  };

  return (
    <section className="relative overflow-hidden pt-8 pb-12 px-4">
      {/* Background glow effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-r from-cyan-600/15 via-blue-600/15 to-indigo-600/15 blur-3xl rounded-full pointer-events-none -z-10" />

      <div className="max-w-4xl mx-auto text-center space-y-6">
        
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-950/60 border border-cyan-800/40 text-cyan-400 text-xs font-semibold backdrop-blur-sm shadow-sm">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" style={{ animationDuration: '6s' }} />
          <span>Быстрый анонимный веб-прокси для свободного интернета</span>
        </div>

        {/* Hero Title */}
        <div className="space-y-3">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-tight">
            Открывай любые сайты через <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-indigo-400 bg-clip-text text-transparent">
              PulseProxyWeb
            </span>
          </h1>
          <p className="text-slate-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            Введи URL-адрес любого веб-сайта и обходи региональные блокировки, цензуру и ограничения провайдера в 1 клик. Без установки расширений и VPN.
          </p>
        </div>

        {/* MAIN URL FORM */}
        <form onSubmit={handleSubmit} className="relative max-w-3xl mx-auto space-y-3">
          
          <div className="relative flex items-center bg-slate-900/90 border-2 border-slate-700/80 hover:border-cyan-500/60 focus-within:border-cyan-500 focus-within:ring-4 focus-within:ring-cyan-500/20 rounded-2xl p-2 transition-all shadow-2xl shadow-cyan-950/30 backdrop-blur-md">
            
            {/* Left Protocol Icon */}
            <div className="flex items-center gap-2 px-3 text-slate-400 border-r border-slate-800">
              <Lock className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-mono font-semibold text-slate-400 hidden sm:inline">https://</span>
            </div>

            {/* Input Field */}
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Вставь ссылку (например: wikipedia.org или reddit.com)..."
              className="flex-1 bg-transparent px-3 py-3 text-white placeholder-slate-500 font-medium text-base focus:outline-none"
              autoFocus
            />

            {/* Paste Button */}
            <button
              type="button"
              onClick={handlePaste}
              title="Вставить из буфера"
              className="p-2.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-xl transition-all mr-1"
            >
              {pasteSuccess ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              ) : (
                <Clipboard className="w-4 h-4" />
              )}
            </button>

            {/* Submit Go Button */}
            <button
              type="submit"
              disabled={!url.trim()}
              className="flex items-center gap-2 px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-lg shadow-cyan-500/25 transition-all transform active:scale-95 text-base"
            >
              <span>Перейти</span>
              <ArrowRight className="w-5 h-5" />
            </button>

          </div>

          {/* Quick options bar underneath input */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-2 text-xs">
            
            {/* Quick Server selector */}
            <div className="flex items-center gap-2 text-slate-400">
              <Server className="w-3.5 h-3.5 text-cyan-400" />
              <span>Локация:</span>
              <select
                value={activeNode.id}
                onChange={(e) => onSelectNode(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-cyan-300 font-medium rounded-lg px-2.5 py-1 focus:outline-none focus:border-cyan-500"
              >
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name} ({n.pingMs}ms)
                  </option>
                ))}
              </select>
            </div>

            {/* Fast settings pills */}
            <div className="flex items-center gap-3">
              {/* Encryption mode */}
              <button
                type="button"
                onClick={() => {
                  const modes: ProxySettings['encodeUrlType'][] = ['raw', 'b64', 'hex'];
                  const nextIdx = (modes.indexOf(settings.encodeUrlType) + 1) % modes.length;
                  onUpdateSettings({ encodeUrlType: modes[nextIdx] });
                }}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition-colors"
                title="Режим шифрования ссылок"
              >
                <KeyRound className="w-3 h-3 text-amber-400" />
                <span>Шифр: <strong className="text-amber-300 uppercase">{settings.encodeUrlType}</strong></span>
              </button>

              {/* Cookies toggle */}
              <button
                type="button"
                onClick={() => onUpdateSettings({ allowCookies: !settings.allowCookies })}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                  settings.allowCookies 
                    ? 'bg-slate-900 border-slate-700 text-slate-300' 
                    : 'bg-rose-950/40 border-rose-800/40 text-rose-300'
                }`}
              >
                <Cookie className="w-3 h-3 text-amber-500" />
                <span>Cookies: {settings.allowCookies ? 'Вкл' : 'Выкл'}</span>
              </button>

              {/* Strip scripts toggle */}
              <button
                type="button"
                onClick={() => onUpdateSettings({ stripScripts: !settings.stripScripts })}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors ${
                  settings.stripScripts 
                    ? 'bg-cyan-950/60 border-cyan-800/50 text-cyan-300' 
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
                title="Отключает JavaScript на целевом сайте для повышенной приватности"
              >
                <FileCode2 className="w-3 h-3 text-cyan-400" />
                <span>Без скриптов: {settings.stripScripts ? 'Да' : 'Нет'}</span>
              </button>
            </div>

          </div>

        </form>

        {/* Realtime site check widget */}
        {isCheckingSite && (
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs text-slate-400 animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
            <span>Проверка доступности сайта...</span>
          </div>
        )}

        {siteCheck && !isCheckingSite && (
          <div className="inline-flex flex-wrap items-center justify-center gap-3 px-4 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 shadow-lg">
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${siteCheck.reachable ? 'bg-emerald-400 animate-ping' : 'bg-rose-500'}`} />
              <span className="font-semibold">{siteCheck.url}</span>
            </div>
            {siteCheck.reachable ? (
              <>
                <span className="text-emerald-400 font-medium">Доступен (HTTP {siteCheck.status})</span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-400">Отклик: {siteCheck.responseTimeMs}ms</span>
                <span className="text-slate-500">•</span>
                <span className="text-cyan-400 font-medium">⚡ Готов к проксированию через PulseProxy</span>
              </>
            ) : (
              <span className="text-rose-400 font-medium">Сайт недоступен напрямую (PulseProxy поможет обойти блокировку)</span>
            )}
          </div>
        )}

        {/* Popular sample bookmarks pills */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
          <span className="text-slate-500 font-medium mr-1">Популярные запросы:</span>
          {sampleUrls.map((sample) => (
            <button
              key={sample.label}
              onClick={() => {
                setUrl(sample.url);
                onLaunchProxy(sample.url);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900/80 hover:bg-cyan-950/60 hover:text-cyan-300 border border-slate-800/80 hover:border-cyan-700/50 transition-all text-slate-300 font-medium"
            >
              {sample.label}
            </button>
          ))}
        </div>

      </div>
    </section>
  );
};
