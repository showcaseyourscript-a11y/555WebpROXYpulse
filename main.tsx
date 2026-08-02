import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  RotateCw, 
  Home, 
  Lock, 
  ShieldCheck, 
  ExternalLink, 
  Maximize2, 
  Minimize2, 
  Smartphone, 
  Monitor, 
  Server, 
  SlidersHorizontal,
  Info,
  Copy,
  Check,
  Globe2,
  X
} from 'lucide-react';
import { ProxySettings, ProxyNode } from '../types';

interface ProxyBrowserWindowProps {
  initialTargetUrl: string;
  settings: ProxySettings;
  activeNode: ProxyNode;
  nodes: ProxyNode[];
  onSelectNode: (nodeId: string) => void;
  onClose: () => void;
  onUpdateSettings: (newSettings: Partial<ProxySettings>) => void;
}

export const ProxyBrowserWindow: React.FC<ProxyBrowserWindowProps> = ({
  initialTargetUrl,
  settings,
  activeNode,
  nodes,
  onSelectNode,
  onClose,
  onUpdateSettings,
}) => {
  const [currentUrlInput, setCurrentUrlInput] = useState(initialTargetUrl);
  const [activeProxiedTarget, setActiveProxiedTarget] = useState(initialTargetUrl);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [historyStack, setHistoryStack] = useState<string[]>([initialTargetUrl]);
  const [historyPointer, setHistoryPointer] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Construct actual backend proxy query URL
  const constructBackendProxyUrl = (targetUrl: string) => {
    let clean = targetUrl.trim();
    if (!/^https?:\/\//i.test(clean)) {
      if (clean.includes('.') && !clean.includes(' ')) {
        clean = 'https://' + clean;
      } else {
        clean = `https://duckduckgo.com/html/?q=${encodeURIComponent(clean)}`;
      }
    }
    
    // Perform encoding if requested
    let encodedParam = clean;
    if (settings.encodeUrlType === 'b64') {
      encodedParam = 'b64:' + btoa(clean);
    } else if (settings.encodeUrlType === 'hex') {
      encodedParam = 'hex:' + Array.from(clean).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    } else {
      encodedParam = encodeURIComponent(clean);
    }

    return `/api/proxy?url=${encodedParam}&region=${activeNode.id}&ua=${settings.userAgent}&allowCookies=${settings.allowCookies}&stripScripts=${settings.stripScripts}&encodeUrlType=${settings.encodeUrlType}`;
  };

  const proxySrc = constructBackendProxyUrl(activeProxiedTarget);

  // Navigate to new URL
  const navigateTo = (newUrl: string) => {
    if (!newUrl) return;
    setIsLoading(true);
    let formatted = newUrl.trim();
    if (!/^https?:\/\//i.test(formatted) && formatted.includes('.')) {
      formatted = 'https://' + formatted;
    }
    setActiveProxiedTarget(formatted);
    setCurrentUrlInput(formatted);

    // Update history
    const nextHistory = historyStack.slice(0, historyPointer + 1);
    nextHistory.push(formatted);
    setHistoryStack(nextHistory);
    setHistoryPointer(nextHistory.length - 1);
  };

  const handleBack = () => {
    if (historyPointer > 0) {
      const prevPointer = historyPointer - 1;
      setHistoryPointer(prevPointer);
      const prevUrl = historyStack[prevPointer];
      setActiveProxiedTarget(prevUrl);
      setCurrentUrlInput(prevUrl);
      setIsLoading(true);
    }
  };

  const handleForward = () => {
    if (historyPointer < historyStack.length - 1) {
      const nextPointer = historyPointer + 1;
      setHistoryPointer(nextPointer);
      const nextUrl = historyStack[nextPointer];
      setActiveProxiedTarget(nextUrl);
      setCurrentUrlInput(nextUrl);
      setIsLoading(true);
    }
  };

  const handleRefresh = () => {
    setIsLoading(true);
    if (iframeRef.current) {
      iframeRef.current.src = proxySrc;
    }
  };

  const handleCopyLink = () => {
    const fullShareUrl = window.location.origin + proxySrc;
    navigator.clipboard.writeText(fullShareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  return (
    <div ref={containerRef} className="flex flex-col h-[calc(100vh-65px)] bg-slate-950 text-slate-100 overflow-hidden">
      
      {/* PROXY BROWSER NAVBAR */}
      <div className="bg-slate-900 border-b border-slate-800 px-3 py-2 flex items-center justify-between gap-2 shadow-md z-30">
        
        {/* Left Navigation Buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={onClose}
            title="Вернуться на главную PulseProxy"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <Home className="w-4 h-4 text-cyan-400" />
          </button>
          
          <button
            onClick={handleBack}
            disabled={historyPointer <= 0}
            title="Назад"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            onClick={handleForward}
            disabled={historyPointer >= historyStack.length - 1}
            title="Вперед"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 disabled:hover:bg-transparent rounded-lg transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={handleRefresh}
            title="Обновить страницу"
            className={`p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors ${isLoading ? 'animate-spin text-cyan-400' : ''}`}
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Center Proxy URL Address Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigateTo(currentUrlInput);
          }}
          className="flex-1 max-w-3xl mx-2 flex items-center bg-slate-950 border border-slate-800 hover:border-slate-700 focus-within:border-cyan-500 rounded-xl px-3 py-1.5 transition-all text-xs"
        >
          <div className="flex items-center gap-1.5 mr-2 text-emerald-400 font-medium shrink-0">
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden md:inline text-[10px] uppercase tracking-wider bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-800/50">
              SSL Proxy
            </span>
          </div>

          <input
            type="text"
            value={currentUrlInput}
            onChange={(e) => setCurrentUrlInput(e.target.value)}
            className="flex-1 bg-transparent text-white font-mono focus:outline-none text-xs"
            placeholder="Введи URL или поисковый запрос..."
          />

          <div className="flex items-center gap-1 ml-2">
            <button
              type="submit"
              className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-lg text-xs transition-all"
            >
              Перейти
            </button>
          </div>
        </form>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1">
          
          {/* Node selector */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-300">
            <Server className="w-3.5 h-3.5 text-cyan-400" />
            <select
              value={activeNode.id}
              onChange={(e) => {
                onSelectNode(e.target.value);
                handleRefresh();
              }}
              className="bg-transparent text-cyan-300 font-medium focus:outline-none cursor-pointer"
            >
              {nodes.map((n) => (
                <option key={n.id} value={n.id} className="bg-slate-900 text-white">
                  {n.name}
                </option>
              ))}
            </select>
          </div>

          {/* Viewport switch (Desktop / Mobile) */}
          <button
            onClick={() => setIsMobileViewport(!isMobileViewport)}
            title={isMobileViewport ? 'Переключить на десктопный вид' : 'Переключить на мобильный вид'}
            className={`p-2 rounded-lg text-xs font-medium transition-colors ${
              isMobileViewport ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            {isMobileViewport ? <Smartphone className="w-4 h-4" /> : <Monitor className="w-4 h-4" />}
          </button>

          {/* Info & Headers Inspector */}
          <button
            onClick={() => setShowInfoModal(true)}
            title="Инспекция ответа &amp; Заголовков"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <Info className="w-4 h-4 text-indigo-400" />
          </button>

          {/* Copy Proxy Link */}
          <button
            onClick={handleCopyLink}
            title="Скопировать прокси-ссылку"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>

          {/* External tab launch */}
          <a
            href={proxySrc}
            target="_blank"
            rel="noreferrer"
            title="Открыть в отдельной вкладке"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-cyan-400" />
          </a>

          {/* Fullscreen */}
          <button
            onClick={toggleFullscreen}
            title="На весь экран"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors hidden sm:block"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Exit viewer */}
          <button
            onClick={onClose}
            title="Закрыть прокси-просмотр"
            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors ml-1"
          >
            <X className="w-4.5 h-4.5" />
          </button>

        </div>

      </div>

      {/* PROXY IFRAME CONTAINER */}
      <div className="flex-1 relative bg-slate-950 flex items-center justify-center overflow-hidden">
        
        {/* Loading Bar Overlay */}
        {isLoading && (
          <div className="absolute top-0 left-0 right-0 z-20 h-1 bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 animate-pulse w-full" />
          </div>
        )}

        <div className={`w-full h-full transition-all duration-300 flex justify-center ${isMobileViewport ? 'p-4' : ''}`}>
          <div className={`w-full h-full bg-white transition-all shadow-2xl ${
            isMobileViewport ? 'max-w-[420px] max-h-[800px] rounded-3xl border-4 border-slate-800 overflow-hidden' : ''
          }`}>
            <iframe
              ref={iframeRef}
              src={proxySrc}
              title="PulseProxy Sandboxed Web Viewer"
              className="w-full h-full border-none"
              onLoad={() => setIsLoading(false)}
              sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-downloads"
            />
          </div>
        </div>

      </div>

      {/* INSPECT RESPONSE & HEADERS MODAL */}
      {showInfoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-cyan-400 font-bold text-lg">
                <Globe2 className="w-5 h-5" />
                <span>Информация об анонимном прокси-сеансе</span>
              </div>
              <button
                onClick={() => setShowInfoModal(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <span className="text-slate-500 font-medium">Целевой URL:</span>
                <p className="font-mono text-cyan-300 break-all">{activeProxiedTarget}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-500">Серверный нод:</span>
                  <p className="font-semibold text-white mt-0.5">{activeNode.name}</p>
                  <span className="text-[10px] text-slate-400 font-mono">IP: {activeNode.ip}</span>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-500">Задержка (Ping):</span>
                  <p className="font-semibold text-emerald-400 mt-0.5">{activeNode.pingMs} ms</p>
                  <span className="text-[10px] text-slate-400">Нагрузка: {activeNode.loadPercentage}%</span>
                </div>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                <span className="text-slate-400 font-medium">Безопасность &amp; Параметры:</span>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-500">Шифрование ссылки:</span>
                    <span className="text-amber-400 uppercase font-mono">{settings.encodeUrlType}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-500">Поддержка Cookies:</span>
                    <span className={settings.allowCookies ? 'text-emerald-400' : 'text-rose-400'}>
                      {settings.allowCookies ? 'Включены' : 'Отключены'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-500">Блокировка скриптов:</span>
                    <span className={settings.stripScripts ? 'text-cyan-400' : 'text-slate-400'}>
                      {settings.stripScripts ? 'Да' : 'Нет'}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-slate-900 pb-1">
                    <span className="text-slate-500">User Agent:</span>
                    <span className="text-slate-300 font-mono text-[10px]">Chrome Desktop</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowInfoModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition-colors"
              >
                Закрыть окно
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
