import { RefreshCw, Sliders, Sun, Moon, Monitor, Play, Square } from 'lucide-react';
import logoUrl from '../assets/logo.png';
import { ThemeMode } from '../types';

interface HeaderProps {
  running: boolean;
  isError: boolean;
  busy: boolean;
  refreshing: boolean;
  activeCount: number;
  themeMode: ThemeMode;
  onToggleStart: () => void;
  onRefresh: () => void;
  onOpenSoundSettings: () => void;
  onThemeChange: (mode: ThemeMode) => void;
}

export function Header({
  running,
  isError,
  busy,
  refreshing,
  activeCount,
  themeMode,
  onToggleStart,
  onRefresh,
  onOpenSoundSettings,
  onThemeChange,
}: HeaderProps) {
  return (
    <header className="app-header">
      <div className="brand">
        <img src={logoUrl} alt="Multiout" className="brand-logo" />
        <div>
          <div className="brand-title">Multiout</div>
          <div className="brand-subtitle">Simultaneous Multi-Device Audio</div>
        </div>
      </div>

      <div className="header-actions">
        <button
          className="icon-btn"
          onClick={onRefresh}
          title="Refresh audio devices"
          type="button"
        >
          <RefreshCw size={14} className={refreshing ? 'spin' : ''} />
          <span>Refresh</span>
        </button>

        <button
          className="icon-btn"
          onClick={onOpenSoundSettings}
          title="Open system sound settings"
          type="button"
        >
          <Sliders size={14} />
          <span>Sound Settings</span>
        </button>

        <div className="theme-switcher" role="group" aria-label="Theme mode">
          <button
            className={`theme-opt ${themeMode === 'dark' ? 'active' : ''}`}
            onClick={() => onThemeChange('dark')}
            title="Dark theme"
            type="button"
          >
            <Moon size={14} />
          </button>
          <button
            className={`theme-opt ${themeMode === 'light' ? 'active' : ''}`}
            onClick={() => onThemeChange('light')}
            title="Light theme"
            type="button"
          >
            <Sun size={14} />
          </button>
          <button
            className={`theme-opt ${themeMode === 'system' ? 'active' : ''}`}
            onClick={() => onThemeChange('system')}
            title="System theme"
            type="button"
          >
            <Monitor size={14} />
          </button>
        </div>

        <button
          className={`master-btn ${running ? 'running' : ''} ${isError && !running ? 'error' : ''}`}
          onClick={onToggleStart}
          disabled={busy}
          type="button"
        >
          <span className={`status-dot ${running ? 'running' : ''} ${isError && !running ? 'error' : ''}`} />
          {running ? (
            <>
              <Square size={13} fill="currentColor" />
              <span>Stop ({activeCount})</span>
            </>
          ) : (
            <>
              <Play size={13} fill="currentColor" />
              <span>{isError ? 'Retry Start' : 'Start Routing'}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
