import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ContainersView from './components/ContainersView';
import ImagesView from './components/ImagesView';
import VolumesView from './components/VolumesView';
import NetworksView from './components/NetworksView';
import CleanupView from './components/CleanupView';
import ComposeView from './components/ComposeView';
import RegistryView from './components/RegistryView';
import SettingsView from './components/SettingsView';
import ContainerDetailsView from './components/ContainerDetailsView';

import LogsModal from './components/LogsModal';
import InspectModal from './components/InspectModal';
import InstallerModal from './components/InstallerModal';
import CommandPalette from './components/CommandPalette';
import ShortcutsModal from './components/ShortcutsModal';
import WhatsNewModal from './components/WhatsNewModal';
import ConfirmModal from './components/ConfirmModal';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer, formatEngineError } from './components/Toast';
import { 
  Sparkles, 
  ArrowRight, 
  X, 
  AlertCircle,
  Sliders,
  Terminal,
  Clock,
  FileText,
  HardDrive,
  Code,
  Layers,
  GitCommit,
  Tag,
  Play,
  Square,
  RotateCw,
  Pause,
  Trash2,
  DownloadCloud
} from 'lucide-react';
import packageJson from '../package.json';

// Wails Go Bridge API bindings
import {
  GetActiveRuntime,
  SwitchRuntime,
  GetSystemInfo,
  GetHostMetrics,
  GetContainers,
  StartContainer,
  StopContainer,
  RestartContainer,
  PauseContainer,
  UnpauseContainer,
  RemoveContainer,
  CreateContainer,
  GetContainerLogs,
  InspectContainer,
  GetImages,
  PullImage,
  RemoveImage,
  TagImage,
  InspectImage,
  GetVolumes,
  CreateVolume,
  RemoveVolume,
  PruneVolumes,
  InspectVolume,
  GetNetworks,
  CreateNetwork,
  RemoveNetwork,
  InspectNetwork,
  OpenComposeProject,
  OpenComposeProjectFromURL,
  ComposeUp,
  ComposeDown,
  ComposeStart,
  ComposeStop,
  ComposeRestart,
  ComposeStageChanges,
  ComposeApplyChanges,
  ComposeDiscardChanges,
  ComposeRefresh,
  ComposeSaveSnapshot,
  ComposeRestoreSnapshot,
  ComposeReadEnv,
  ComposeSaveEnv,
  ComposeDeleteEnv,
  SearchRegistry,
  SearchAllRegistries,
  GetRegistryTags,
  GetRegistryMetadata,
  GetFavorites,
  AddFavorite,
  RemoveFavorite,
  GetConfig,
  GetAppVersion,
  CheckForAppUpdate,
  SetTheme,
  GetSystemTheme,
  DetectRuntimes,
  GetInstallPlan,
  GetStartPlan,
  StartRuntime,
  InstallRuntime,
  SelectDirectoryDialog,
  ExecHostCommand,
  ExecHostCommandSession,
  GetHostCwd,
  GetHostCwdSession,
  SetHostCwd,
  SetHostCwdSession,
  CancelHostCommand,
  CancelHostCommandSession,
  CloseHostTerminalSession,
  CloseHostTerminal,
  GetHostHomeDir
} from '../wailsjs/go/main/App';
import { WindowIsMaximised, WindowToggleMaximise } from '../wailsjs/runtime/runtime';
import UpdateModal from './components/UpdateModal';
import BottomTerminal from './components/BottomTerminal';

export default function App() {
  const [activeTab, setActiveTab] = useState('containers');
  const [visitedTabs, setVisitedTabs] = useState(() => new Set(['containers']));

  useEffect(() => {
    setVisitedTabs(prev => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  const [selectedContainerId, setSelectedContainerId] = useState(null);
  const [activeRuntime, setActiveRuntime] = useState('docker');
  const [systemInfo, setSystemInfo] = useState(null);
  const [hostMetrics, setHostMetrics] = useState(null);
  const [runtimesStatus, setRuntimesStatus] = useState(null);
  const activeRuntimeRef = useRef(activeRuntime);
  activeRuntimeRef.current = activeRuntime;
  const runtimesStatusRef = useRef(runtimesStatus);
  runtimesStatusRef.current = runtimesStatus;
  const isReconnectingRef = useRef(false);
  const lastReconnectAttemptRef = useRef(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [appConfig, setAppConfig] = useState(null);
  const [theme, setTheme] = useState('dark');
  const [appVersion, setAppVersion] = useState(packageJson?.version || '0.9.10');
  const [activeComposeDir, setActiveComposeDir] = useState(null);
  const [preselectedImageForRun, setPreselectedImageForRun] = useState(null);

  // Navigation layout style: 'sidebar' (contextual drilldown) vs 'tabs' (horizontal subtabs)
  const [navigationStyle, setNavigationStyle] = useState(() => {
    try {
      const saved = localStorage.getItem('dockit:nav_style');
      if (saved === 'tabs' || saved === 'sidebar') return saved;
    } catch (_) {}
    return 'sidebar';
  });

  const handleSetNavigationStyle = useCallback((style) => {
    setNavigationStyle(style);
    try {
      localStorage.setItem('dockit:nav_style', style);
    } catch (_) {}
  }, []);

  // Contextual subtab states for drill-down views
  const [containerSubTab, setContainerSubTab] = useState('overview');
  const [composeSubTab, setComposeSubTab] = useState('services');
  const [composeProjectInfo, setComposeProjectInfo] = useState(null);
  const [registryDetailTab, setRegistryDetailTab] = useState('overview');
  const [registryImageInfo, setRegistryImageInfo] = useState(null);

  // Track whether the frameless window is currently maximized
  const [isMaximised, setIsMaximised] = useState(false);

  const checkMaximised = useCallback(() => {
    if (typeof WindowIsMaximised === 'function') {
      WindowIsMaximised().then(setIsMaximised).catch(() => {});
    } else if (window.runtime?.WindowIsMaximised) {
      window.runtime.WindowIsMaximised().then(setIsMaximised).catch(() => {});
    }
  }, []);

  useEffect(() => {
    checkMaximised();
    window.addEventListener('resize', checkMaximised);
    return () => window.removeEventListener('resize', checkMaximised);
  }, [checkMaximised]);

  // Bottom Host Terminal Drawer state & global hotkey (Ctrl + ` / Cmd + `)
  const [terminalDrawerOpen, setTerminalDrawerOpen] = useState(false);

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      // Toggle bottom host terminal drawer
      if ((e.ctrlKey || e.metaKey) && (e.key === '`' || e.code === 'Backquote')) {
        e.preventDefault();
        setTerminalDrawerOpen((prev) => !prev);
        return;
      }

      // Quick filter focus with '/' key when not already inside an input/textarea
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const activeTag = document.activeElement?.tagName?.toLowerCase();
        if (activeTag === 'input' || activeTag === 'textarea' || document.activeElement?.isContentEditable) return;
        
        const searchInput = document.querySelector(
          'main input[type="text"]:not([disabled]), main input[type="search"]:not([disabled])'
        );
        if (searchInput) {
          e.preventDefault();
          searchInput.focus();
          searchInput.select?.();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleToggleMaximise = useCallback(() => {
    if (typeof WindowToggleMaximise === 'function') {
      WindowToggleMaximise();
    } else if (window.runtime?.WindowToggleMaximise) {
      window.runtime.WindowToggleMaximise();
    }
    setTimeout(checkMaximised, 120);
  }, [checkMaximised]);

  // Immediately query app version from Go backend on mount
  useEffect(() => {
    GetAppVersion().then((ver) => {
      if (ver) setAppVersion(ver);
    }).catch(console.warn);
  }, []);

  // Domain states
  const [containers, setContainers] = useState([]);
  const [images, setImages] = useState([]);
  const [volumes, setVolumes] = useState([]);
  const [networks, setNetworks] = useState([]);
  const [favorites, setFavorites] = useState([]);

  // Modals
  const [logsModal, setLogsModal] = useState({ open: false, id: '', name: '' });
  const [inspectModal, setInspectModal] = useState({ open: false, title: '', data: null });
  const [showInstaller, setShowInstaller] = useState(false);
  const [isStartingEngine, setIsStartingEngine] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [showUpdateToast, setShowUpdateToast] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [showWhatsNewToast, setShowWhatsNewToast] = useState(() => {
    try {
      const current = (packageJson?.version || '0.9.10').replace(/^v/, '');
      const lastSeen = localStorage.getItem('dockit:last_seen_version');
      return lastSeen !== current;
    } catch {
      return false;
    }
  });
  const dismissWhatsNewToast = useCallback((openModal = false) => {
    setShowWhatsNewToast(false);
    try {
      localStorage.setItem('dockit:last_seen_version', String(appVersion).replace(/^v/, ''));
    } catch {}
    if (openModal) setShowWhatsNew(true);
  }, [appVersion]);
  const [toasts, setToasts] = useState([]);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    isDanger: true,
    resolve: null
  });

  const requestConfirmation = useCallback(({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', isDanger = true }) => {
    return new Promise((resolve) => {
      setConfirmModal({
        isOpen: true,
        title,
        message,
        confirmText,
        cancelText,
        isDanger,
        resolve
      });
    });
  }, []);

  const handleConfirmModalAction = useCallback((confirmed) => {
    if (confirmModal.resolve) {
      confirmModal.resolve(confirmed);
    }
    setConfirmModal(prev => ({ ...prev, isOpen: false, resolve: null }));
  }, [confirmModal]);

  const addToast = useCallback((message, type = 'info', title = null, duration = 4500) => {
    const id = Date.now().toString(36) + Math.random().toString(36).substring(2, 6);
    setToasts(prev => [...prev.slice(-4), { id, message, type, title, duration }]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Global keyboard shortcuts (Ctrl+K for Command Palette, ? for Shortcuts, Esc for modals)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
      } else if ((e.key === '?' || (e.shiftKey && e.key === '/')) && !['input', 'textarea'].includes(document.activeElement?.tagName?.toLowerCase()) && !document.activeElement?.isContentEditable) {
        e.preventDefault();
        setShowShortcuts(prev => !prev);
      } else if (e.key === 'Escape') {
        if (confirmModal.isOpen) {
          handleConfirmModalAction(false);
        } else if (showWhatsNew) {
          setShowWhatsNew(false);
        } else if (showShortcuts) {
          setShowShortcuts(false);
        } else if (commandPaletteOpen) {
          setCommandPaletteOpen(false);
        } else if (inspectModal.open) {
          setInspectModal({ open: false, title: '', data: null });
        } else if (logsModal.open) {
          setLogsModal({ open: false, id: '', name: '' });
        } else if (updateModalOpen) {
          setUpdateModalOpen(false);
        } else if (showInstaller) {
          setShowInstaller(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, showShortcuts, showWhatsNew, inspectModal.open, logsModal.open, updateModalOpen, showInstaller, confirmModal.isOpen, handleConfirmModalAction]);

  // Apply theme to document root
  const applyThemeToDOM = async (t) => {
    const root = document.documentElement;
    if (t === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else if (t === 'dark') {
      root.classList.remove('light');
      root.classList.add('dark');
    } else {
      // System: first check backend desktop portal (e.g. Cinnamon, GNOME, Mint)
      try {
        const sys = await GetSystemTheme();
        if (sys === 'dark') {
          root.classList.remove('light');
          root.classList.add('dark');
          return;
        } else if (sys === 'light') {
          root.classList.remove('dark');
          root.classList.add('light');
          return;
        }
      } catch (e) {
        // Fallback to WebKit media query
      }
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      if (prefersDark) {
        root.classList.remove('light');
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
      }
    }
  };

  const handleSetTheme = async (newTheme) => {
    setTheme(newTheme);
    await applyThemeToDOM(newTheme);
    try {
      await SetTheme(newTheme);
    } catch (e) {
      console.error(e);
    }
  };

  // Initial load & runtime synchronization
  const refreshAll = useCallback(async () => {
    setIsRefreshing(true);
    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 6000));
    try {
      await Promise.race([
        Promise.allSettled([
          GetActiveRuntime(),
          GetSystemInfo(),
          GetHostMetrics(),
          DetectRuntimes(),
          GetContainers(true),
          GetImages(false),
          GetVolumes(),
          GetNetworks(),
          GetFavorites(),
          GetConfig(),
          GetAppVersion()
        ]).then(([rt, info, metrics, runtimes, cList, iList, vList, nList, favs, cfg, ver]) => {
          if (rt?.status === 'fulfilled' && rt.value) setActiveRuntime(rt.value);
          if (info?.status === 'fulfilled') {
            setSystemInfo(info.value);
          } else {
            setSystemInfo(null);
          }
          if (metrics?.status === 'fulfilled' && metrics.value) setHostMetrics(metrics.value);
          if (runtimes?.status === 'fulfilled' && runtimes.value) {
            setRuntimesStatus(runtimes.value);
            const targetRt = rt?.status === 'fulfilled' && rt.value ? rt.value : activeRuntimeRef.current;
            if (
              targetRt &&
              targetRt !== 'none' &&
              runtimes.value[targetRt]?.running &&
              info?.status === 'rejected' &&
              !isReconnectingRef.current &&
              Date.now() - lastReconnectAttemptRef.current > 5000
            ) {
              isReconnectingRef.current = true;
              lastReconnectAttemptRef.current = Date.now();
              SwitchRuntime(targetRt)
                .then(() => refreshAll())
                .catch(() => {})
                .finally(() => {
                  isReconnectingRef.current = false;
                });
            }
          }
          if (cList?.status === 'fulfilled' && Array.isArray(cList.value)) {
            setContainers(cList.value);
          } else {
            setContainers([]);
          }
          if (iList?.status === 'fulfilled' && Array.isArray(iList.value)) {
            setImages(iList.value);
          } else {
            setImages([]);
          }
          if (vList?.status === 'fulfilled' && Array.isArray(vList.value)) {
            setVolumes(vList.value);
          } else {
            setVolumes([]);
          }
          if (nList?.status === 'fulfilled' && Array.isArray(nList.value)) {
            setNetworks(nList.value);
          } else {
            setNetworks([]);
          }
          if (favs?.status === 'fulfilled' && Array.isArray(favs.value)) setFavorites(favs.value);
          if (ver?.status === 'fulfilled' && ver.value) setAppVersion(ver.value);
          if (cfg?.status === 'fulfilled' && cfg.value) {
            setAppConfig(cfg.value);
            if (cfg.value.ui?.theme) {
              setTheme(cfg.value.ui.theme);
              applyThemeToDOM(cfg.value.ui.theme);
            }
          }
        }),
        timeoutPromise
      ]);
    } catch (err) {
      console.error('Error refreshing Dockit state:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
    let offlineTicks = 0;
    const interval = setInterval(() => {
      // Skip background polling when window is minimized or hidden to conserve CPU and RAM
      if (typeof document !== 'undefined' && document.hidden) return;

      const currentRt = activeRuntimeRef.current;
      const status = runtimesStatusRef.current;
      const isEngineOffline = currentRt === 'none' || (status && status[currentRt] && status[currentRt].running === false);

      if (!isEngineOffline) {
        GetContainers(true).then((list) => {
          if (Array.isArray(list)) setContainers(list);
        }).catch(() => {
          offlineTicks++;
          if (offlineTicks >= 2) {
            offlineTicks = 0;
            DetectRuntimes().then((st) => {
              if (st) setRuntimesStatus(st);
            }).catch(() => {});
          }
        });
      } else {
        // When runtime is stopped/offline, back off container calls to save CPU and socket thrashing.
        // Periodically check DetectRuntimes() (~every 12s) to detect if daemon was started outside Dockit.
        offlineTicks++;
        if (offlineTicks >= 3) {
          offlineTicks = 0;
          DetectRuntimes().then((st) => {
            if (st) {
              setRuntimesStatus(st);
              if (st[currentRt]?.running) {
                SwitchRuntime(currentRt)
                  .catch(() => {})
                  .finally(() => refreshAll());
              }
            }
          }).catch(() => {});
        }
      }

      GetHostMetrics().then((m) => {
        if (m) setHostMetrics(m);
      }).catch(() => {});
    }, 4000);

    // Auto-sync state when user switches back to Dockit, throttled to avoid duplicate focus+visibility scans
    let lastFocusRefresh = 0;
    const triggerFocusRefresh = () => {
      const now = Date.now();
      if (now - lastFocusRefresh < 4000) return;
      lastFocusRefresh = now;
      refreshAll();
    };

    const handleFocus = () => {
      triggerFocusRefresh();
    };

    const handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        triggerFocusRefresh();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refreshAll]);

  // Check for app updates
  const handleCheckForUpdates = useCallback(async (manual = false) => {
    setIsCheckingUpdate(true);
    try {
      const res = await CheckForAppUpdate();
      if (res) {
        setUpdateInfo(res);
        if (res.currentVersion) {
          setAppVersion(res.currentVersion);
        }
        if (res.available) {
          if (manual) {
            setUpdateModalOpen(true);
          } else {
            setShowUpdateToast(true);
          }
        } else if (manual) {
          setUpdateModalOpen(true);
        }
      }
    } catch (err) {
      console.warn('Update check failed:', err);
      if (manual) {
        addToast(`Could not check for updates: ${err}`, 'warning', 'Update Check');
      }
    } finally {
      setIsCheckingUpdate(false);
    }
  }, [addToast]);

  // Background check for update shortly after app startup (if enabled in preferences)
  useEffect(() => {
    if (appConfig?.ui?.autoCheckUpdates === false) return;
    const timer = setTimeout(() => {
      handleCheckForUpdates(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [appConfig?.ui?.autoCheckUpdates, handleCheckForUpdates]);

  // Runtime Switch Handler
  const handleSwitchRuntime = async (target) => {
    try {
      const chosen = await SwitchRuntime(target);
      setActiveRuntime(chosen || target);
      addToast(`Switched active engine to ${chosen || target}`, 'success');
      await refreshAll();
    } catch (err) {
      console.warn(`Could not connect to ${target}:`, err);
      setActiveRuntime(target);
      addToast(formatEngineError(err), 'error', `Failed to Switch to ${target}`);
      await refreshAll();
    }
  };

  const handleStartActiveEngine = async () => {
    setIsStartingEngine(true);
    try {
      await StartRuntime(activeRuntime);
      await SwitchRuntime(activeRuntime).catch(() => {});
      addToast(`${activeRuntime === 'podman' ? 'Podman' : 'Docker'} engine started successfully!`, 'success');
      await refreshAll();
    } catch (err) {
      addToast(`Failed to start engine: ${err?.message || err}`, 'error');
      setShowInstaller(true);
    } finally {
      setIsStartingEngine(false);
    }
  };

  // Container handlers
  const handleStartContainer = async (id) => {
    try {
      await CloseHostTerminal(`container-${id}`).catch(() => {});
      await StartContainer(id);
      addToast('Container started successfully', 'success');
      await refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Start Container');
    }
  };

  const handleStopContainer = async (id) => {
    try {
      await CloseHostTerminal(`container-${id}`).catch(() => {});
      await StopContainer(id, 10);
      addToast('Container stopped', 'info');
      await refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Stop Container');
    }
  };

  const handleRestartContainer = async (id) => {
    try {
      await CloseHostTerminal(`container-${id}`).catch(() => {});
      await RestartContainer(id, 10);
      addToast('Container restarted', 'success');
      await refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Restart Container');
    }
  };

  const handlePauseContainer = async (id) => {
    try {
      await PauseContainer(id);
      addToast('Container paused', 'info');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Pause Container');
    }
  };

  const handleUnpauseContainer = async (id) => {
    try {
      await UnpauseContainer(id);
      addToast('Container resumed', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Resume Container');
    }
  };

  const handleRemoveContainer = async (id, force = false) => {
    const ok = await requestConfirmation({
      title: 'Delete Container',
      message: 'Are you sure you want to permanently delete this container? All unsaved data in the container rootfs will be removed.',
      confirmText: 'Delete Container',
      isDanger: true
    });
    if (!ok) return;
    try {
      await RemoveContainer(id, force, true);
      addToast('Container deleted', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Delete Container');
    }
  };

  const handleCreateContainer = async (opts) => {
    try {
      await CreateContainer(opts);
      addToast('Container created successfully', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Container Creation Failed');
    }
  };

  const handleInspectContainer = async (id, name) => {
    try {
      const data = await InspectContainer(id);
      setInspectModal({
        open: true,
        title: `Container Inspect: ${name || id.substring(0, 12)}`,
        data
      });
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Inspect Failed');
    }
  };

  const handleBatchStartContainers = async (ids) => {
    let success = 0;
    let fail = 0;
    for (const id of ids) {
      try {
        await StartContainer(id);
        success++;
      } catch {
        fail++;
      }
    }
    if (success > 0) addToast(`Started ${success} container${success > 1 ? 's' : ''}`, 'success');
    if (fail > 0) addToast(`Failed to start ${fail} container${fail > 1 ? 's' : ''}`, 'error');
    refreshAll();
  };

  const handleBatchStopContainers = async (ids) => {
    let success = 0;
    let fail = 0;
    for (const id of ids) {
      try {
        await StopContainer(id);
        success++;
      } catch {
        fail++;
      }
    }
    if (success > 0) addToast(`Stopped ${success} container${success > 1 ? 's' : ''}`, 'success');
    if (fail > 0) addToast(`Failed to stop ${fail} container${fail > 1 ? 's' : ''}`, 'error');
    refreshAll();
  };

  const handleBatchRestartContainers = async (ids) => {
    let success = 0;
    let fail = 0;
    for (const id of ids) {
      try {
        await RestartContainer(id);
        success++;
      } catch {
        fail++;
      }
    }
    if (success > 0) addToast(`Restarted ${success} container${success > 1 ? 's' : ''}`, 'success');
    if (fail > 0) addToast(`Failed to restart ${fail} container${fail > 1 ? 's' : ''}`, 'error');
    refreshAll();
  };

  const handleBatchRemoveContainers = async (ids) => {
    const ok = await requestConfirmation({
      title: `Delete ${ids.length} Container${ids.length > 1 ? 's' : ''}`,
      message: `Are you sure you want to permanently delete ${ids.length} selected container${ids.length > 1 ? 's' : ''}? Unsaved data in rootfs will be removed.`,
      confirmText: `Delete ${ids.length} Container${ids.length > 1 ? 's' : ''}`,
      isDanger: true
    });
    if (!ok) return false;
    let success = 0;
    let fail = 0;
    for (const id of ids) {
      try {
        await RemoveContainer(id, true, true);
        success++;
      } catch {
        fail++;
      }
    }
    if (success > 0) addToast(`Deleted ${success} container${success > 1 ? 's' : ''}`, 'success');
    if (fail > 0) addToast(`Failed to delete ${fail} container${fail > 1 ? 's' : ''}`, 'error');
    refreshAll();
    return true;
  };

  // Image handlers
  const handlePullImage = async (ref) => {
    try {
      addToast(`Pulling ${ref}...`, 'info', 'Pull Started');
      await PullImage(ref);
      addToast(`Successfully pulled ${ref}`, 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', `Failed to Pull ${ref}`);
      throw err;
    }
  };

  const handleRemoveImage = async (id, force = false) => {
    const ok = await requestConfirmation({
      title: 'Delete Image',
      message: 'Are you sure you want to delete this image from your local storage?',
      confirmText: 'Delete Image',
      isDanger: true
    });
    if (!ok) return;
    try {
      await RemoveImage(id, force);
      addToast('Image deleted successfully', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Delete Image');
    }
  };

  const handleTagImage = async (id, newTag) => {
    try {
      await TagImage(id, newTag);
      addToast(`Tagged image as ${newTag}`, 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Tag Image');
    }
  };

  const handleInspectImage = async (id, name) => {
    try {
      const data = await InspectImage(id);
      setInspectModal({
        open: true,
        title: `Image Inspect: ${name || id.substring(0, 12)}`,
        data
      });
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Inspect Failed');
    }
  };

  const handleBatchRemoveImages = async (ids) => {
    const ok = await requestConfirmation({
      title: `Delete ${ids.length} Image${ids.length > 1 ? 's' : ''}`,
      message: `Are you sure you want to delete ${ids.length} selected image${ids.length > 1 ? 's' : ''} from local storage?`,
      confirmText: `Delete ${ids.length} Image${ids.length > 1 ? 's' : ''}`,
      isDanger: true
    });
    if (!ok) return false;
    let success = 0;
    let fail = 0;
    for (const id of ids) {
      try {
        await RemoveImage(id, false);
        success++;
      } catch {
        fail++;
      }
    }
    if (success > 0) addToast(`Deleted ${success} image${success > 1 ? 's' : ''}`, 'success');
    if (fail > 0) addToast(`Failed to delete ${fail} image${fail > 1 ? 's' : ''}`, 'error');
    refreshAll();
    return true;
  };

  // Volume handlers
  const handleCreateVolume = async (opts) => {
    try {
      await CreateVolume(opts);
      addToast('Volume created successfully', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Create Volume');
    }
  };

  const handleRemoveVolume = async (name, force = false) => {
    const ok = await requestConfirmation({
      title: 'Delete Volume',
      message: `Are you sure you want to delete volume "${name}"? Data stored on this volume will be permanently erased.`,
      confirmText: 'Delete Volume',
      isDanger: true
    });
    if (!ok) return false;
    try {
      await RemoveVolume(name, force);
      addToast(`Volume "${name}" deleted`, 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Delete Volume');
    }
  };

  const handleBatchRemoveVolumes = async (names) => {
    const ok = await requestConfirmation({
      title: `Delete ${names.length} Volume${names.length > 1 ? 's' : ''}`,
      message: `Are you sure you want to delete ${names.length} selected volume${names.length > 1 ? 's' : ''}? Data stored on these volumes will be permanently erased.`,
      confirmText: `Delete ${names.length} Volume${names.length > 1 ? 's' : ''}`,
      isDanger: true
    });
    if (!ok) return false;
    let success = 0;
    let fail = 0;
    for (const name of names) {
      try {
        await RemoveVolume(name, false);
        success++;
      } catch {
        fail++;
      }
    }
    if (success > 0) addToast(`Deleted ${success} volume${success > 1 ? 's' : ''}`, 'success');
    if (fail > 0) addToast(`Failed to delete ${fail} volume${fail > 1 ? 's' : ''}`, 'error');
    refreshAll();
    return true;
  };

  const handlePruneVolumes = async () => {
    const ok = await requestConfirmation({
      title: 'Prune Unused Volumes',
      message: 'Are you sure you want to prune all volumes not currently attached to any container? This cannot be undone.',
      confirmText: 'Prune Volumes',
      isDanger: true
    });
    if (!ok) return;
    try {
      await PruneVolumes();
      addToast('Unused volumes pruned', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Prune Volumes');
    }
  };

  const handleInspectVolume = async (name) => {
    try {
      const data = await InspectVolume(name);
      setInspectModal({
        open: true,
        title: `Volume Inspect: ${name}`,
        data
      });
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Inspect Failed');
    }
  };

  // Network handlers
  const handleCreateNetwork = async (opts) => {
    try {
      await CreateNetwork(opts);
      addToast('Network created successfully', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Create Network');
    }
  };

  const handleRemoveNetwork = async (id) => {
    const ok = await requestConfirmation({
      title: 'Delete Network',
      message: 'Are you sure you want to delete this network?',
      confirmText: 'Delete Network',
      isDanger: true
    });
    if (!ok) return;
    try {
      await RemoveNetwork(id);
      addToast('Network deleted successfully', 'success');
      refreshAll();
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Failed to Delete Network');
    }
  };

  const handleInspectNetwork = async (id) => {
    try {
      const data = await InspectNetwork(id);
      setInspectModal({
        open: true,
        title: `Network Inspect: ${id.substring(0, 12)}`,
        data
      });
    } catch (err) {
      addToast(formatEngineError(err), 'error', 'Inspect Failed');
    }
  };

  // Registry favorites
  const handleAddFavorite = async (name) => {
    await AddFavorite(name);
    const f = await GetFavorites();
    setFavorites(f || []);
  };

  const handleRemoveFavorite = async (name) => {
    await RemoveFavorite(name);
    const f = await GetFavorites();
    setFavorites(f || []);
  };

  // Compute active contextual drill-down navigation for the sidebar
  const contextualNav = useMemo(() => {
    if (navigationStyle !== 'sidebar') return null;

    // 1. Container Details Sub-Navigation
    if (activeTab === 'containers' && selectedContainerId) {
      const c = containers.find((item) => item.id === selectedContainerId);
      const name = c?.name?.replace(/^\//, '') || selectedContainerId.slice(0, 12);
      const isRunning = c?.state === 'running';
      const isPaused = c?.state === 'paused';
      const statusText = isRunning ? 'Running' : isPaused ? 'Paused' : 'Stopped';
      const badgeColor = isRunning
        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
        : isPaused
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : 'bg-slate-800 text-slate-400 border-slate-700';

      const containerActions = [];
      if (isRunning) {
        containerActions.push({
          label: 'Stop',
          icon: Square,
          variant: 'warning',
          onClick: () => handleStopContainer(selectedContainerId)
        });
        containerActions.push({
          label: 'Pause',
          icon: Pause,
          variant: 'default',
          onClick: () => handlePauseContainer(selectedContainerId)
        });
      } else if (isPaused) {
        containerActions.push({
          label: 'Unpause',
          icon: Play,
          variant: 'success',
          onClick: () => handleUnpauseContainer(selectedContainerId)
        });
      } else {
        containerActions.push({
          label: 'Start',
          icon: Play,
          variant: 'success',
          onClick: () => handleStartContainer(selectedContainerId)
        });
      }

      containerActions.push({
        label: 'Restart',
        icon: RotateCw,
        variant: 'default',
        onClick: () => handleRestartContainer(selectedContainerId)
      });

      containerActions.push({
        icon: Trash2,
        variant: 'danger',
        title: 'Delete Container',
        onClick: async () => {
          await handleRemoveContainer(selectedContainerId, true);
          setSelectedContainerId(null);
        }
      });

      return {
        type: 'container',
        backLabel: 'Containers',
        title: name,
        subtitle: `ID: ${selectedContainerId.slice(0, 12)} • ${c?.image || 'Container'}`,
        copyText: selectedContainerId,
        badge: { text: statusText, color: badgeColor },
        onBack: () => setSelectedContainerId(null),
        activeSubTab: containerSubTab,
        onSelectSubTab: setContainerSubTab,
        actions: containerActions,
        subTabs: [
          { id: 'overview', label: 'Overview & Health', icon: Sliders },
          { id: 'terminal', label: 'Terminal Exec', icon: Terminal },
          { id: 'logs', label: 'Live Logs', icon: Clock },
          { id: 'env', label: 'Environment', icon: FileText },
          { id: 'mounts', label: 'Volumes & Mounts', icon: HardDrive },
          { id: 'raw', label: 'Inspect JSON', icon: Code }
        ]
      };
    }

    // 2. Compose Studio Project Sub-Navigation
    if (activeTab === 'compose' && composeProjectInfo) {
      const subTabs = [
        { id: 'services', label: `Services (${composeProjectInfo.serviceCount ?? 0})`, icon: Layers },
        { id: 'editor', label: 'YAML Testing Studio', icon: Code }
      ];
      if (composeProjectInfo.hasEnv) {
        subTabs.push({ id: 'env', label: 'Environment (.env)', icon: FileText });
      }
      subTabs.push({ id: 'snapshots', label: `Git Snapshots (${composeProjectInfo.snapshotCount ?? 0})`, icon: GitCommit });
      subTabs.push({ id: 'output', label: 'Terminal Output', icon: Terminal });

      const composeActions = [];
      const isStackActive = composeProjectInfo.status === 'running' || composeProjectInfo.status === 'partial';
      if (isStackActive) {
        if (composeProjectInfo.onStop) {
          composeActions.push({
            label: 'Stop',
            icon: Square,
            variant: 'warning',
            onClick: composeProjectInfo.onStop
          });
        }
        if (composeProjectInfo.onRestart) {
          composeActions.push({
            label: 'Restart',
            icon: RotateCw,
            variant: 'default',
            onClick: composeProjectInfo.onRestart
          });
        }
        if (composeProjectInfo.onDown) {
          composeActions.push({
            label: 'Down',
            icon: Square,
            variant: 'danger',
            onClick: composeProjectInfo.onDown
          });
        }
      } else {
        if (composeProjectInfo.onUp) {
          composeActions.push({
            label: 'Up',
            icon: Play,
            variant: 'success',
            onClick: composeProjectInfo.onUp
          });
        }
      }

      return {
        type: 'compose',
        backLabel: 'Projects',
        title: composeProjectInfo.name || 'Compose Project',
        subtitle: composeProjectInfo.dir,
        copyText: composeProjectInfo.dir,
        badge: {
          text: composeProjectInfo.status || 'Active',
          color: composeProjectInfo.status === 'running'
            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            : 'bg-slate-800 text-slate-400 border-slate-700'
        },
        onBack: () => {
          if (composeProjectInfo.onClose) composeProjectInfo.onClose();
        },
        activeSubTab: composeSubTab,
        onSelectSubTab: setComposeSubTab,
        actions: composeActions,
        subTabs
      };
    }

    // 3. Registry Image Details Sub-Navigation
    if (activeTab === 'registry' && registryImageInfo) {
      const registryActions = [];
      if (registryImageInfo.onPull) {
        registryActions.push({
          label: 'Pull :latest',
          icon: DownloadCloud,
          variant: 'success',
          onClick: registryImageInfo.onPull
        });
      }

      return {
        type: 'registry',
        backLabel: 'Search Results',
        title: registryImageInfo.name,
        subtitle: registryImageInfo.registry?.toUpperCase(),
        copyText: registryImageInfo.name,
        badge: registryImageInfo.isOfficial ? { text: 'Official', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' } : null,
        onBack: () => {
          if (registryImageInfo.onClose) registryImageInfo.onClose();
        },
        activeSubTab: registryDetailTab,
        onSelectSubTab: setRegistryDetailTab,
        actions: registryActions,
        subTabs: [
          { id: 'overview', label: 'Overview & Docs', icon: FileText },
          { id: 'tags', label: `Tags (${registryImageInfo.tagCount ?? 0})`, icon: Tag }
        ]
      };
    }

    return null;
  }, [
    navigationStyle,
    activeTab,
    selectedContainerId,
    containers,
    containerSubTab,
    composeProjectInfo,
    composeSubTab,
    registryImageInfo,
    registryDetailTab
  ]);

  // Calculate container stats
  const runningContainers = containers.filter(c => c.status === 'running').length;

  return (
    <div
      className={`h-screen w-screen bg-transparent select-none overflow-hidden font-sans transition-all duration-150 ${
        isMaximised ? 'p-0' : 'p-1.5'
      }`}
    >
      <div
        className={`app-window-frame flex h-full w-full bg-slate-950 text-slate-100 overflow-hidden transition-all duration-200 relative ${
          isMaximised
            ? 'rounded-none border-0 shadow-none'
            : 'rounded-xl border border-slate-700/80 shadow-[0_4px_16px_rgba(0,0,0,0.5),0_0_0_1px_rgba(100,116,139,0.35)]'
        }`}
      >
        {/* Left Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setSelectedContainerId(null);
            setActiveTab(tab);
          }}
          activeRuntime={activeRuntime}
          systemInfo={systemInfo}
          runtimesStatus={runtimesStatus}
          onOpenInstaller={() => setShowInstaller(true)}
          hostMetrics={hostMetrics}
          stats={{
            runningContainers,
            totalContainers: containers.length
          }}
          appVersion={appVersion}
          updateAvailable={Boolean(updateInfo?.available)}
          onOpenUpdateModal={() => setUpdateModalOpen(true)}
          navigationStyle={navigationStyle}
          contextualNav={contextualNav}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          {/* Global Header */}
          <Header
            activeRuntime={activeRuntime}
            onSwitchRuntime={handleSwitchRuntime}
            onRefresh={refreshAll}
            isRefreshing={isRefreshing}
            systemInfo={systemInfo}
            runtimesStatus={runtimesStatus}
            onOpenInstaller={() => setShowInstaller(true)}
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            onOpenShortcuts={() => setShowShortcuts(true)}
            isMaximised={isMaximised}
            onToggleMaximise={handleToggleMaximise}
          />

          {/* Engine offline / not installed banner */}
          {activeRuntime !== 'none' && runtimesStatus && runtimesStatus[activeRuntime] && (!runtimesStatus[activeRuntime].installed || !runtimesStatus[activeRuntime].running) && (
            <div className={`engine-status-banner px-4 py-2.5 border-b flex items-center justify-between text-xs z-10 shrink-0 transition-colors ${
              !runtimesStatus[activeRuntime].installed
                ? 'engine-status-banner-rose bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-950/40 dark:border-rose-900/60 dark:text-rose-300'
                : 'engine-status-banner-amber bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-900/60 dark:text-amber-300'
            }`}>
              <div className="flex items-center gap-2.5 font-medium">
                <AlertCircle className={`w-4 h-4 shrink-0 ${
                  !runtimesStatus[activeRuntime].installed ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                }`} />
                <span>
                  {!runtimesStatus[activeRuntime].installed
                    ? `${activeRuntime === 'podman' ? 'Podman' : 'Docker'} is not installed on this system.`
                    : `${activeRuntime === 'podman' ? 'Podman' : 'Docker'} daemon is stopped or unreachable.`
                  }
                </span>
              </div>
              <div className="flex items-center gap-2">
                {runtimesStatus[activeRuntime].installed && (
                  <button
                    onClick={handleStartActiveEngine}
                    disabled={isStartingEngine}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-600 dark:hover:bg-emerald-500 shadow-xs transition cursor-pointer disabled:opacity-50"
                  >
                    <Play className={`w-3.5 h-3.5 fill-current ${isStartingEngine ? 'animate-pulse' : ''}`} />
                    {isStartingEngine ? 'Starting...' : `Start ${activeRuntime === 'podman' ? 'Podman' : 'Docker'}`}
                  </button>
                )}
                <button
                  onClick={() => setShowInstaller(true)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold border transition-all cursor-pointer shadow-xs ${
                    !runtimesStatus[activeRuntime].installed
                      ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 dark:bg-rose-900/70 dark:hover:bg-rose-800 dark:border-rose-700 dark:text-rose-100'
                      : 'bg-amber-500 hover:bg-amber-600 text-slate-950 border-amber-600 dark:bg-amber-900/70 dark:hover:bg-amber-800 dark:border-amber-700 dark:text-amber-100'
                  }`}
                >
                  {!runtimesStatus[activeRuntime].installed ? 'Install Engine' : 'Setup & Diagnostics'}
                </button>
              </div>
            </div>
          )}

        {/* View Switcher wrapped in ErrorBoundary */}
        <ErrorBoundary onReset={refreshAll}>
          <main className="flex-1 flex overflow-hidden relative">
            {visitedTabs.has('containers') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden view-enter"
                style={{ display: activeTab === 'containers' ? 'flex' : 'none' }}
              >
                {selectedContainerId ? (
                  <ContainerDetailsView
                    containerId={selectedContainerId}
                    containerSummary={containers.find((item) => item.id === selectedContainerId)}
                    isTabActive={activeTab === 'containers'}
                    onBack={() => setSelectedContainerId(null)}
                    onRefreshList={refreshAll}
                    onToast={addToast}
                    onConfirm={requestConfirmation}
                    onOpenLogs={(id, name) => setLogsModal({ open: true, id, name })}
                    navigationStyle={navigationStyle}
                    activeSubTab={containerSubTab}
                    onSubTabChange={setContainerSubTab}
                  />
                ) : (
                  <ContainersView
                    containers={containers}
                    images={images}
                    networks={networks}
                    volumes={volumes}
                    loading={isRefreshing}
                    onRefresh={refreshAll}
                    onStart={handleStartContainer}
                    onStop={handleStopContainer}
                    onRestart={handleRestartContainer}
                    onPause={handlePauseContainer}
                    onUnpause={handleUnpauseContainer}
                    onRemove={handleRemoveContainer}
                    onCreate={handleCreateContainer}
                    onOpenLogs={(id, name) => setLogsModal({ open: true, id, name })}
                    onInspect={handleInspectContainer}
                    onSelectContainer={(id) => {
                      setContainerSubTab('overview');
                      setSelectedContainerId(id);
                    }}
                    onExec={(id) => {
                      setContainerSubTab('terminal');
                      setSelectedContainerId(id);
                    }}
                    onBatchStart={handleBatchStartContainers}
                    onBatchStop={handleBatchStopContainers}
                    onBatchRestart={handleBatchRestartContainers}
                    onBatchRemove={handleBatchRemoveContainers}
                    preselectedImage={preselectedImageForRun}
                    onClearPreselectedImage={() => setPreselectedImageForRun(null)}
                  />
                )}
              </div>
            )}

            {visitedTabs.has('images') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden"
                style={{ display: activeTab === 'images' ? 'flex' : 'none' }}
              >
                <ImagesView
                  images={images}
                  loading={isRefreshing}
                  onRefresh={refreshAll}
                  onPull={handlePullImage}
                  onRemove={handleRemoveImage}
                  onBatchRemove={handleBatchRemoveImages}
                  onTag={handleTagImage}
                  onInspect={handleInspectImage}
                  onRun={(imageTag) => {
                    setPreselectedImageForRun(imageTag);
                    setSelectedContainerId(null);
                    setActiveTab('containers');
                  }}
                />
              </div>
            )}

            {visitedTabs.has('volumes') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden"
                style={{ display: activeTab === 'volumes' ? 'flex' : 'none' }}
              >
                <VolumesView
                  volumes={volumes}
                  loading={isRefreshing}
                  onRefresh={refreshAll}
                  onCreate={handleCreateVolume}
                  onRemove={handleRemoveVolume}
                  onBatchRemove={handleBatchRemoveVolumes}
                  onPrune={handlePruneVolumes}
                  onInspect={handleInspectVolume}
                  onConfirm={requestConfirmation}
                />
              </div>
            )}

            {visitedTabs.has('networks') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden"
                style={{ display: activeTab === 'networks' ? 'flex' : 'none' }}
              >
                <NetworksView
                  networks={networks}
                  loading={isRefreshing}
                  onRefresh={refreshAll}
                  onCreate={handleCreateNetwork}
                  onRemove={handleRemoveNetwork}
                  onInspect={handleInspectNetwork}
                />
              </div>
            )}

            {visitedTabs.has('cleanup') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden"
                style={{ display: activeTab === 'cleanup' ? 'flex' : 'none' }}
              >
                <CleanupView
                  activeRuntime={activeRuntime}
                  isConnected={Boolean(systemInfo)}
                />
              </div>
            )}

            {visitedTabs.has('compose') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden"
                style={{ display: activeTab === 'compose' ? 'flex' : 'none' }}
              >
                <ComposeView
                  containers={containers}
                  onOpenLogs={(id, name) => setLogsModal({ open: true, id, name })}
                  onOpenLocal={OpenComposeProject}
                  onOpenURL={OpenComposeProjectFromURL}
                  onSelectDirectory={SelectDirectoryDialog}
                  onUp={ComposeUp}
                  onDown={ComposeDown}
                  onStart={ComposeStart}
                  onStop={ComposeStop}
                  onRestart={ComposeRestart}
                  onStageChanges={ComposeStageChanges}
                  onApplyChanges={ComposeApplyChanges}
                  onDiscardChanges={ComposeDiscardChanges}
                  onRefreshProject={ComposeRefresh}
                  onSaveSnapshot={ComposeSaveSnapshot}
                  onRestoreSnapshot={ComposeRestoreSnapshot}
                  onReadEnv={ComposeReadEnv}
                  onSaveEnv={ComposeSaveEnv}
                  onDeleteEnv={ComposeDeleteEnv}
                  onToast={addToast}
                  onConfirm={requestConfirmation}
                  onActiveProjectChange={setActiveComposeDir}
                  navigationStyle={navigationStyle}
                  activeSubTab={composeSubTab}
                  onSubTabChange={setComposeSubTab}
                  onProjectChange={setComposeProjectInfo}
                />
              </div>
            )}

            {visitedTabs.has('registry') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden"
                style={{ display: activeTab === 'registry' ? 'flex' : 'none' }}
              >
                <RegistryView
                  onSearch={SearchRegistry}
                  onSearchAll={SearchAllRegistries}
                  onGetTags={GetRegistryTags}
                  onGetMetadata={GetRegistryMetadata}
                  onPull={handlePullImage}
                  onAddFavorite={handleAddFavorite}
                  onRemoveFavorite={handleRemoveFavorite}
                  favorites={favorites}
                  onToast={addToast}
                  navigationStyle={navigationStyle}
                  activeSubTab={registryDetailTab}
                  onSubTabChange={setRegistryDetailTab}
                  onSelectedImageChange={setRegistryImageInfo}
                />
              </div>
            )}

            {visitedTabs.has('settings') && (
              <div
                className="flex-1 flex flex-col h-full overflow-hidden"
                style={{ display: activeTab === 'settings' ? 'flex' : 'none' }}
              >
                <SettingsView
                  config={appConfig}
                  activeRuntime={activeRuntime}
                  onSwitchRuntime={handleSwitchRuntime}
                  onOpenInstaller={() => setShowInstaller(true)}
                  theme={theme}
                  onSetTheme={handleSetTheme}
                  navigationStyle={navigationStyle}
                  onSetNavigationStyle={handleSetNavigationStyle}
                  appVersion={appVersion}
                  onCheckForUpdates={() => handleCheckForUpdates(true)}
                  isCheckingUpdates={isCheckingUpdate}
                  onOpenShortcuts={() => setShowShortcuts(true)}
                  onOpenWhatsNew={() => dismissWhatsNewToast(true)}
                  onToast={addToast}
                />
              </div>
            )}
          </main>
        </ErrorBoundary>

        {/* Bottom Host Terminal Drawer */}
        <BottomTerminal
          isOpen={terminalDrawerOpen}
          onToggle={() => setTerminalDrawerOpen((prev) => !prev)}
          onClose={() => setTerminalDrawerOpen(false)}
          onExecHostCommand={ExecHostCommand}
          onExecHostCommandSession={ExecHostCommandSession}
          onGetHostCwd={GetHostCwd}
          onGetHostCwdSession={GetHostCwdSession}
          onSetHostCwd={SetHostCwd}
          onSetHostCwdSession={SetHostCwdSession}
          onCancelHostCommand={CancelHostCommand}
          onCancelHostCommandSession={CancelHostCommandSession}
          onCloseHostTerminalSession={CloseHostTerminalSession}
          onGetHostHomeDir={GetHostHomeDir}
          activeComposeDir={activeComposeDir}
          hostMetrics={hostMetrics}
          systemInfo={systemInfo}
          runningContainersCount={runningContainers}
        />
      </div>

      {/* Floating Modal Portals */}
      <LogsModal
        isOpen={logsModal.open}
        onClose={() => setLogsModal({ open: false, id: '', name: '' })}
        containerId={logsModal.id}
        containerName={logsModal.name}
        onFetchLogs={GetContainerLogs}
      />

      <InspectModal
        isOpen={inspectModal.open}
        onClose={() => setInspectModal({ open: false, title: '', data: null })}
        title={inspectModal.title}
        data={inspectModal.data}
      />

      <InstallerModal
        isOpen={showInstaller}
        onClose={() => setShowInstaller(false)}
        onDetect={DetectRuntimes}
        onGetPlan={GetInstallPlan}
        onGetStartPlan={GetStartPlan}
        onStartEngine={StartRuntime}
        onInstall={InstallRuntime}
        onInstalled={async () => {
          await refreshAll();
        }}
      />

      <UpdateModal
        isOpen={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        updateInfo={updateInfo}
        onCheckAgain={() => handleCheckForUpdates(true)}
        isChecking={isCheckingUpdate}
      />

      <ShortcutsModal
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />

      <WhatsNewModal
        isOpen={showWhatsNew}
        onClose={() => setShowWhatsNew(false)}
        appVersion={appVersion}
      />

      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        containers={containers}
        images={images}
        volumes={volumes}
        networks={networks}
        activeRuntime={activeRuntime}
        theme={theme}
        onNavigate={(tab, containerId = null) => {
          setActiveTab(tab);
          if (containerId) {
            setSelectedContainerId(containerId);
          } else {
            setSelectedContainerId(null);
          }
        }}
        onSwitchRuntime={handleSwitchRuntime}
        onToggleTheme={() => handleSetTheme(theme === 'dark' ? 'light' : 'dark')}
        onRefresh={refreshAll}
        onCheckUpdates={() => handleCheckForUpdates(true)}
        onOpenInstaller={() => setShowInstaller(true)}
        onOpenWhatsNew={() => dismissWhatsNewToast(true)}
        onContainerAction={async (action, id, name) => {
          if (action === 'start') await handleStartContainer(id);
          else if (action === 'stop') await handleStopContainer(id);
          else if (action === 'restart') await handleRestartContainer(id);
          else if (action === 'logs') setLogsModal({ open: true, id, name });
          else if (action === 'inspect') await handleInspectContainer(id, name);
        }}
        onInspectImage={handleInspectImage}
        onInspectVolume={handleInspectVolume}
        onPruneVolumes={handlePruneVolumes}
      />

      {/* Non-intrusive Update Toast Notification */}
      {showUpdateToast && updateInfo?.available && !updateModalOpen && (
        <div className="fixed bottom-5 right-5 z-40 max-w-sm w-full bg-slate-900/95 border border-cyan-500/40 rounded-xl p-4 shadow-2xl shadow-cyan-500/20 backdrop-blur-md animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                  Dockit Update Available
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800/60">
                    v{String(updateInfo.latestVersion).replace(/^v/, '')}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  A newer release is ready with improvements &amp; fixes.
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowUpdateToast(false)}
              className="text-slate-400 hover:text-slate-200 p-0.5 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              onClick={() => setShowUpdateToast(false)}
              className="text-[11px] px-2.5 py-1 text-slate-400 hover:text-slate-200 transition"
            >
              Later
            </button>
            <button
              onClick={() => {
                setShowUpdateToast(false);
                setUpdateModalOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-slate-950 text-xs font-bold shadow-sm shadow-cyan-500/20 hover:brightness-110 transition"
            >
              <span>View Update</span>
              <ArrowRight className="w-3 h-3 stroke-[3]" />
            </button>
          </div>
        </div>
      )}

      {/* Non-intrusive "What's New" Release Notes Notification */}
      {showWhatsNewToast && !showUpdateToast && !updateModalOpen && !showWhatsNew && (
        <div className="fixed bottom-5 right-5 z-40 max-w-sm w-full bg-slate-900/95 border border-emerald-500/40 rounded-xl p-4 shadow-2xl shadow-emerald-500/15 backdrop-blur-md animate-in slide-in-from-bottom-5 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                  Updated to Dockit
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/60">
                    v{String(appVersion).replace(/^v/, '')}
                  </span>
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                  See the latest features, UX upgrades &amp; fixes.
                </p>
              </div>
            </div>
            <button
              onClick={() => dismissWhatsNewToast(false)}
              className="text-slate-400 hover:text-slate-200 p-0.5 transition cursor-pointer"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              onClick={() => dismissWhatsNewToast(false)}
              className="text-[11px] px-2.5 py-1 text-slate-400 hover:text-slate-200 transition cursor-pointer"
            >
              Dismiss
            </button>
            <button
              onClick={() => dismissWhatsNewToast(true)}
              className="flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 text-xs font-bold shadow-sm shadow-emerald-500/20 hover:brightness-110 transition cursor-pointer"
            >
              <span>Release Notes</span>
              <ArrowRight className="w-3 h-3 stroke-[3]" />
            </button>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        isDanger={confirmModal.isDanger}
        onConfirm={() => handleConfirmModalAction(true)}
        onCancel={() => handleConfirmModalAction(false)}
      />

      {/* Global Toast Notification System */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
      </div>
    </div>
  );
}
