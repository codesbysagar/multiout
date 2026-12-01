import { useEffect, useMemo, useState } from 'react';
import { Speaker } from 'lucide-react';
import { api, onEvent } from './wailsBridge';
import { AppState, OutputStats, StatusEvent, ThemeMode } from './types';
import { Header } from './components/Header';
import { InputSourceList } from './components/InputSourceList';
import { OutputDeviceCard } from './components/OutputDeviceCard';
import { LogDrawer } from './components/LogDrawer';

function resolveTheme(mode: ThemeMode): 'dark' | 'light' {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return mode;
}

export default function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [statsMap, setStatsMap] = useState<Record<string, OutputStats>>({});
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Sync theme attribute on <html>
  useEffect(() => {
    const mode = state?.themeMode ?? 'dark';
    const apply = () => {
      document.documentElement.setAttribute('data-theme', resolveTheme(mode));
    };
    apply();

    if (mode === 'system') {
      const mq = window.matchMedia('(prefers-color-scheme: light)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [state?.themeMode]);

  // Initial load + real-time Wails event subscriptions
  useEffect(() => {
    api.getAppState().then(setState).catch(console.error);

    const offLogsAppend = onEvent<string>('logs:append', (line) => {
      setState((prev) => {
        if (!prev) return prev;
        const nextLogs = [...prev.logs, line].slice(-300);
        return { ...prev, logs: nextLogs };
      });
    });

    const offLogsClear = onEvent('logs:clear', () => {
      setState((prev) => (prev ? { ...prev, logs: [] } : prev));
    });

    const offStatus = onEvent<StatusEvent>('status:change', (ev) => {
      setIsError(ev.isError);
      setState((prev) => (prev ? { ...prev, running: ev.running } : prev));
    });

    const offStats = onEvent<OutputStats[] | null>('stats:update', (list) => {
      if (!list) {
        setStatsMap({});
        return;
      }
      const next: Record<string, OutputStats> = {};
      for (const item of list) {
        next[item.id] = item;
      }
      setStatsMap(next);
    });

    return () => {
      offLogsAppend();
      offLogsClear();
      offStatus();
      offStats();
    };
  }, []);

  const enabledCount = useMemo(
    () => state?.playbackDevices.filter((d) => d.enabled).length ?? 0,
    [state?.playbackDevices],
  );

  const handleToggleStart = async () => {
    if (!state || busy) return;
    setBusy(true);
    try {
      if (state.running) {
        await api.stop();
        setState((prev) => (prev ? { ...prev, running: false } : prev));
        setStatsMap({});
      } else {
        setIsError(false);
        await api.start();
        const refreshed = await api.getAppState();
        setState(refreshed);
      }
    } catch (err) {
      console.error(err);
      setIsError(true);
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const next = await api.refreshDevices();
      setState(next);
    } finally {
      setTimeout(() => setRefreshing(false), 350);
    }
  };

  const handleSelectCapture = async (id: string) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            selectedCaptureId: id,
            captureDevices: prev.captureDevices.map((d) => ({ ...d, selected: d.id === id })),
          }
        : prev,
    );
    await api.selectCaptureDevice(id);
  };

  const handleToggleEnabled = async (id: string, enabled: boolean) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            playbackDevices: prev.playbackDevices.map((d) => (d.id === id ? { ...d, enabled } : d)),
          }
        : prev,
    );
    await api.setOutputEnabled(id, enabled);
  };

  const handleVolumeChange = async (id: string, volumeDb: number) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            playbackDevices: prev.playbackDevices.map((d) => (d.id === id ? { ...d, volumeDb } : d)),
          }
        : prev,
    );
    await api.setOutputVolumeDb(id, volumeDb);
  };

  const handleToggleMuted = async (id: string, muted: boolean) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            playbackDevices: prev.playbackDevices.map((d) => (d.id === id ? { ...d, muted } : d)),
          }
        : prev,
    );
    await api.setOutputMuted(id, muted);
  };

  const handleDelayChange = async (id: string, delayMs: number) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            playbackDevices: prev.playbackDevices.map((d) => (d.id === id ? { ...d, delayMs } : d)),
          }
        : prev,
    );
    await api.setOutputDelay(id, delayMs);
  };

  const handleThemeChange = async (mode: ThemeMode) => {
    setState((prev) => (prev ? { ...prev, themeMode: mode } : prev));
    await api.setThemeMode(mode);
  };

  if (!state) {
    return (
      <div className="app-shell" data-theme="dark">
        <div className="empty-state" style={{ flex: 1 }}>
          Loading audio devices...
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Header
        running={state.running}
        isError={isError}
        busy={busy}
        refreshing={refreshing}
        activeCount={enabledCount}
        themeMode={state.themeMode}
        onToggleStart={handleToggleStart}
        onRefresh={handleRefresh}
        onOpenSoundSettings={() => api.openSoundSettings()}
        onThemeChange={handleThemeChange}
      />

      <main className="workspace">
        <InputSourceList
          devices={state.captureDevices}
          os={state.os}
          virtualSinkName={state.virtualSinkName}
          onSelect={handleSelectCapture}
          onOpenSoundSettings={() => api.openSoundSettings()}
          onOpenUrl={(url) => api.openExternalUrl(url)}
        />

        <section className="pane">
          <div className="pane-header">
            <div className="pane-title-group">
              <div className="pane-title">
                <Speaker size={15} />
                <span>Output Destinations</span>
              </div>
              <div className="pane-subtitle">
                Enable multiple devices with independent gain &amp; lip-sync delay
              </div>
            </div>
            <span className="count-badge">
              {enabledCount} / {state.playbackDevices.length} active
            </span>
          </div>

          <div className="pane-scroll">
            {state.playbackDevices.length === 0 ? (
              <div className="empty-state">
                <Speaker size={24} />
                <div>No playback devices detected.</div>
              </div>
            ) : (
              state.playbackDevices.map((dev) => (
                <OutputDeviceCard
                  key={dev.id}
                  device={dev}
                  stats={statsMap[dev.id]}
                  running={state.running}
                  onToggleEnabled={handleToggleEnabled}
                  onVolumeChange={handleVolumeChange}
                  onToggleMuted={handleToggleMuted}
                  onDelayChange={handleDelayChange}
                />
              ))
            )}
          </div>
        </section>
      </main>

      <LogDrawer logs={state.logs} onClear={() => api.clearLogs()} />
    </div>
  );
}
