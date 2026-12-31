import React, { useState, useEffect, useMemo } from 'react';
import { marked } from 'marked';
import {
  Sparkles,
  X,
  ExternalLink,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { BrowserOpenURL } from '../../wailsjs/runtime/runtime';
import { GetReleaseNotes } from '../../wailsjs/go/main/App';

marked.setOptions({
  gfm: true,
  breaks: true,
});

export default function WhatsNewModal({ isOpen, onClose, appVersion = '0.9.10' }) {
  const [markdown, setMarkdown] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    const loadNotes = async () => {
      setLoading(true);
      try {
        let notes = '';
        if (typeof GetReleaseNotes === 'function') {
          notes = await GetReleaseNotes();
        } else if (window.go?.main?.App?.GetReleaseNotes) {
          notes = await window.go.main.App.GetReleaseNotes();
        }
        if (!cancelled) {
          setMarkdown(notes || `# Dockit v${String(appVersion).replace(/^v/, '')}\n\nRelease notes for the current installed version are available on GitHub.`);
        }
      } catch (err) {
        if (!cancelled) {
          setMarkdown(`# Dockit v${String(appVersion).replace(/^v/, '')}\n\nFailed to load local release notes: ${err}`);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadNotes();
    return () => { cancelled = true; };
  }, [isOpen, appVersion]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const renderedHtml = useMemo(() => {
    if (!markdown) return '';
    try {
      return marked.parse(markdown);
    } catch {
      return '';
    }
  }, [markdown]);

  if (!isOpen) return null;

  const openExternal = (url) => {
    if (typeof BrowserOpenURL === 'function') BrowserOpenURL(url);
    else if (window.runtime?.BrowserOpenURL) window.runtime.BrowserOpenURL(url);
    else window.open(url, '_blank');
  };

  const handleMarkdownClick = (e) => {
    const anchor = e.target.closest('a');
    if (anchor && anchor.href) {
      e.preventDefault();
      openExternal(anchor.href);
    }
  };

  const cleanVersion = String(appVersion).replace(/^v/, '');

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
                Release Notes
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-mono font-semibold">
                  v{cleanVersion}
                </span>
              </h2>
              <p className="text-xs text-slate-400">Changes included in your currently installed version</p>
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

        {/* Scrollable Release Notes Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-xs text-slate-400">
              <RefreshCw className="w-4 h-4 animate-spin text-cyan-400" />
              <span>Loading release notes...</span>
            </div>
          ) : (
            <div
              className="readme-markdown max-w-full overflow-x-auto text-xs text-slate-300 leading-relaxed select-text"
              onClick={handleMarkdownClick}
              dangerouslySetInnerHTML={{ __html: renderedHtml }}
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => openExternal(`https://github.com/Amanbig/dockit/releases/tag/v${cleanVersion}`)}
            className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition cursor-pointer"
          >
            <span>View v{cleanVersion} on GitHub</span>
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
