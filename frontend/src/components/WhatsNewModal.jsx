import React, { useEffect } from 'react';
import {
  Sparkles,
  X,
  Terminal,
  Tag,
  Shield,
  Play,
  Download,
  Keyboard,
  Copy,
  ExternalLink,
  CheckCircle2,
  Package
} from 'lucide-react';
import { BrowserOpenURL } from '../../wailsjs/runtime/runtime';

const RELEASE_HIGHLIGHTS = [
  {
    version: '0.9.9',
    date: 'December 2026',
    badge: 'Latest',
    title: '1-Click Container Exec, Image Filters & Core Upgrades',
    items: [
      {
        icon: Terminal,
        color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        title: '1-Click Interactive Shell (Exec)',
        desc: 'Running container rows now include a >_ Shell button to jump straight into an interactive PTY session.'
      },
      {
        icon: Tag,
        color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
        title: 'Images Tagged & Dangling Filter',
        desc: 'Filter local images by All, Tagged, or Dangling (<untagged>) with a live dangling count badge.'
      },
      {
        icon: Package,
        color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
        title: 'Core Runtime & Bundler Updates',
        desc: 'Upgraded Moby client v0.6.4, Moby API v1.57.1, Wails v2.17.3, Vite 8.4.4, and Lucide 1.94.0.'
      },
      {
        icon: Sparkles,
        color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
        title: "What's New Release Notes",
        desc: 'Automatic post-update notification and in-app changelog modal so you never miss new features.'
      }
    ]
  },
  {
    version: '0.9.8',
    date: 'November 2026',
    title: 'Run from Image & Log Export',
    items: [
      {
        icon: Play,
        color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
        title: '1-Click Run Container from Image',
        desc: 'Click ▶ Run on any image row to open the Create Container modal pre-filled with that image tag.'
      },
      {
        icon: Download,
        color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
        title: 'Export Container Logs (.log)',
        desc: 'Download full or filtered container logs directly to disk from the Logs modal.'
      }
    ]
  },
  {
    version: '0.9.7',
    date: 'November 2026',
    title: 'Developer Shortcuts & Quick-Copy',
    items: [
      {
        icon: Keyboard,
        color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
        title: 'Keyboard Shortcuts Cheatsheet (?)',
        desc: 'Press ? anywhere or click the Help icon in the header to search all keyboard shortcuts.'
      },
      {
        icon: Copy,
        color: 'text-slate-300 bg-slate-800 border-slate-700',
        title: 'Container Row Quick-Copy',
        desc: 'Hover over container rows to copy full container IDs and image names in one click.'
      }
    ]
  }
];

export default function WhatsNewModal({ isOpen, onClose, appVersion = '0.9.9' }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const openReleases = () => {
    const url = 'https://github.com/Amanbig/dockit/releases';
    if (typeof BrowserOpenURL === 'function') BrowserOpenURL(url);
    else if (window.runtime?.BrowserOpenURL) window.runtime.BrowserOpenURL(url);
    else window.open(url, '_blank');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 text-cyan-400 border border-cyan-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                What&apos;s New in Dockit
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-mono font-semibold">
                  v{String(appVersion).replace(/^v/, '')}
                </span>
              </h2>
              <p className="text-xs text-slate-400">Recent features, developer UX upgrades, and improvements</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-100 hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Release Sections */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {RELEASE_HIGHLIGHTS.map((release) => (
            <div key={release.version} className="space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-100 bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">
                    v{release.version}
                  </span>
                  <span className="text-xs font-semibold text-slate-200">{release.title}</span>
                  {release.badge && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold">
                      {release.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500">{release.date}</span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {release.items.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700/80 transition"
                    >
                      <div className={`p-2 rounded-lg border shrink-0 mt-0.5 ${item.color}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-slate-100">{item.title}</h4>
                        <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between">
          <button
            type="button"
            onClick={openReleases}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition cursor-pointer"
          >
            <span>Full Changelog on GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-xs font-bold shadow-md shadow-cyan-500/20 transition cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Got it</span>
          </button>
        </div>
      </div>
    </div>
  );
}
