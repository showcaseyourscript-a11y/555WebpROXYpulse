import React, { useState, useEffect } from 'react';
import { ProxySettings, ProxyNode, Bookmark, HistoryItem } from './types';
import { POPULAR_BOOKMARKS } from './data/bookmarks';
import { Header } from './components/Header';
import { UrlInputSection } from './components/UrlInputSection';
import { ProxyBrowserWindow } from './components/ProxyBrowserWindow';
import { ProxySettingsModal } from './components/ProxySettingsModal';
import { HistoryAndBookmarks } from './components/HistoryAndBookmarks';
import { FaqSection } from './components/FaqSection';
import { SpeedTestModal } from './components/SpeedTestModal';
import { ShieldCheck, Zap, Lock } from 'lucide-react';

const INITIAL_NODES: ProxyNode[] = [
  { id: 'us_east', name: 'US East (New York)', country: 'US', ip: '198.51.100.45', pingMs: 24, status: 'Online', loadPercentage: 38 },
  { id: 'us_west', name: 'US West (Oregon)', country: 'US', ip: '198.51.100.88', pingMs: 42, status: 'Online', loadPercentage: 45 },
  { id: 'eu_de', name: 'EU (Frankfurt)', country: 'DE', ip: '185.220.101.5', pingMs: 18, status: 'Online', loadPercentage: 29 },
  { id: 'eu_uk', name: 'UK (London)', country: 'GB', ip: '185.220.102.12', pingMs: 32, status: 'Online', loadPercentage: 51 },
  { id: 'asia_jp', name: 'Asia (Tokyo)', country: 'JP', ip: '153.120.40.99', pingMs: 85, status: 'Online', loadPercentage: 22 },
];

export default function App() {
  const [settings, setSettings] = useState<ProxySettings>(() => {
    const saved = localStorage.getItem('pulse_proxy_settings');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return {
      serverRegion: 'us_east',
      encodeUrlType: 'raw',
      allowCookies: true,
      stripScripts: false,
      removeObjects: false,
      userAgent: 'desktop_chrome',
      viewMode: 'iframe',
    };
  });

  const [activeNodeId, setActiveNodeId] = useState<string>('us_east');
  const [nodes] = useState<ProxyNode[]>(INITIAL_NODES);
  
  const [bookmarks, setBookmarks] = useState<Bookmark[]>(() => {
    const saved = localStorage.getItem('pulse_proxy_bookmarks');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return POPULAR_BOOKMARKS;
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('pulse_proxy_history');
    if (saved) {
      try { return JSON.parse(saved); } catch {}
    }
    return [];
  });

  const [activeTargetUrl, setActiveTargetUrl] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSpeedTestOpen, setIsSpeedTestOpen] = useState(false);

  // Save settings, bookmarks, history to localStorage
  useEffect(() => {
    localStorage.setItem('pulse_proxy_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('pulse_proxy_bookmarks', JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem('pulse_proxy_history', JSON.stringify(history));
  }, [history]);

  const activeNode = nodes.find(n => n.id === activeNodeId) || nodes[0];

  const handleUpdateSettings = (newSettings: Partial<ProxySettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const handleLaunchProxy = (url: string) => {
    if (!url.trim()) return;
    
    // Add to history
    const newItem: HistoryItem = {
      id: Date.now().toString(),
      url: url.trim(),
      title: url.trim().replace(/^https?:\/\//i, ''),
      timestamp: Date.now(),
      region: activeNode.name,
    };

    setHistory(prev => [newItem, ...prev.slice(0, 49)]);
    setActiveTargetUrl(url.trim());
  };

  const handleAddBookmark = (newBookmark: Omit<Bookmark, 'id'>) => {
    const item: Bookmark = {
      ...newBookmark,
      id: Date.now().toString(),
    };
    setBookmarks(prev => [item, ...prev]);
  };

  const handleDeleteBookmark = (id: string) => {
    setBookmarks(prev => prev.filter(b => b.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col selection:bg-cyan-500 selection:text-white">
      
      {/* Top Header Navigation */}
      <Header
        settings={settings}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenSpeedTest={() => setIsSpeedTestOpen(true)}
        activeNode={activeNode}
        nodes={nodes}
        onSelectNode={setActiveNodeId}
        isProxyActive={activeTargetUrl !== null}
        onCloseProxy={() => setActiveTargetUrl(null)}
      />

      {/* Main View Area */}
      {activeTargetUrl ? (
        /* PROXY BROWSER VIEWER MODE */
        <ProxyBrowserWindow
          initialTargetUrl={activeTargetUrl}
          settings={settings}
          activeNode={activeNode}
          nodes={nodes}
          onSelectNode={setActiveNodeId}
          onClose={() => setActiveTargetUrl(null)}
          onUpdateSettings={handleUpdateSettings}
        />
      ) : (
        /* PROXY HOMEPAGE LANDING MODE */
        <main className="flex-1 space-y-8 pb-16">
          
          {/* Hero Input Section */}
          <UrlInputSection
            onLaunchProxy={handleLaunchProxy}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            nodes={nodes}
            activeNode={activeNode}
            onSelectNode={setActiveNodeId}
          />

          {/* Bookmarks & History */}
          <HistoryAndBookmarks
            bookmarks={bookmarks}
            history={history}
            onLaunchUrl={handleLaunchProxy}
            onAddBookmark={handleAddBookmark}
            onDeleteBookmark={handleDeleteBookmark}
            onClearHistory={handleClearHistory}
          />

          {/* FAQ Section */}
          <FaqSection />

        </main>
      )}

      {/* Footer */}
      {!activeTargetUrl && (
        <footer className="border-t border-slate-900 bg-slate-950/90 py-6 px-4 text-xs text-slate-400">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-cyan-600 flex items-center justify-center text-white">
                <Zap className="w-3.5 h-3.5 fill-current" />
              </div>
              <span className="font-bold text-white">PulseProxyWeb</span>
              <span>— Быстрый анонимный веб-прокси</span>
            </div>

            <div className="flex items-center gap-4 text-slate-400">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                256-bit SSL Encrypted
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                No Logs Policy
              </span>
            </div>
          </div>
        </footer>
      )}

      {/* Modals */}
      <ProxySettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        nodes={nodes}
        activeNode={activeNode}
        onSelectNode={setActiveNodeId}
      />

      <SpeedTestModal
        isOpen={isSpeedTestOpen}
        onClose={() => setIsSpeedTestOpen(false)}
        nodes={nodes}
        onSelectNode={setActiveNodeId}
      />

    </div>
  );
}
