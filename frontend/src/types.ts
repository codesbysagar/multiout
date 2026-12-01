export type ThemeMode = 'dark' | 'light' | 'system';

export interface CaptureDevice {
  id: string;
  name: string;
  isDefault: boolean;
  selected: boolean;
}

export interface PlaybackDevice {
  id: string;
  name: string;
  isDefault: boolean;
  enabled: boolean;
  volumeDb: number;
  muted: boolean;
  delayMs: number;
}

export interface OutputStats {
  id: string;
  peak: number;
  underruns: number;
  overruns: number;
  enabled: boolean;
}

export interface StatusEvent {
  running: boolean;
  status: string;
  isError: boolean;
}

export interface AppState {
  running: boolean;
  os: string;
  themeMode: ThemeMode;
  hasVirtualSink: boolean;
  virtualSinkName: string;
  captureDevices: CaptureDevice[];
  selectedCaptureId: string;
  playbackDevices: PlaybackDevice[];
  logs: string[];
}
