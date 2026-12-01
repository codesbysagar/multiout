import { AppState } from './types';

interface WailsAppBindings {
  GetAppState(): Promise<AppState>;
  RefreshDevices(): Promise<AppState>;
  SelectCaptureDevice(id: string): Promise<void>;
  Start(): Promise<void>;
  Stop(): Promise<void>;
  SetOutputEnabled(id: string, enabled: boolean): Promise<void>;
  SetOutputVolumeDB(id: string, db: number): Promise<void>;
  SetOutputMuted(id: string, muted: boolean): Promise<void>;
  SetOutputDelay(id: string, delayMs: number): Promise<void>;
  SetThemeMode(mode: string): Promise<void>;
  OpenSoundSettings(): Promise<void>;
  OpenExternalURL(url: string): Promise<void>;
  ClearLogs(): Promise<void>;
}

interface WailsRuntime {
  EventsOn(eventName: string, callback: (...data: any[]) => void): () => void;
}

declare global {
  interface Window {
    go?: {
      ui?: {
        App?: WailsAppBindings;
      };
    };
    runtime?: WailsRuntime;
  }
}

function getApp(): WailsAppBindings {
  const app = window.go?.ui?.App;
  if (!app) {
    throw new Error('Wails backend bindings are not available');
  }
  return app;
}

export const api = {
  getAppState: () => getApp().GetAppState(),
  refreshDevices: () => getApp().RefreshDevices(),
  selectCaptureDevice: (id: string) => getApp().SelectCaptureDevice(id),
  start: () => getApp().Start(),
  stop: () => getApp().Stop(),
  setOutputEnabled: (id: string, enabled: boolean) => getApp().SetOutputEnabled(id, enabled),
  setOutputVolumeDb: (id: string, db: number) => getApp().SetOutputVolumeDB(id, db),
  setOutputMuted: (id: string, muted: boolean) => getApp().SetOutputMuted(id, muted),
  setOutputDelay: (id: string, delayMs: number) => getApp().SetOutputDelay(id, delayMs),
  setThemeMode: (mode: string) => getApp().SetThemeMode(mode),
  openSoundSettings: () => getApp().OpenSoundSettings(),
  openExternalUrl: (url: string) => getApp().OpenExternalURL(url),
  clearLogs: () => getApp().ClearLogs(),
};

export function onEvent<T>(eventName: string, handler: (payload: T) => void): () => void {
  if (window.runtime?.EventsOn) {
    return window.runtime.EventsOn(eventName, handler);
  }
  return () => {};
}
