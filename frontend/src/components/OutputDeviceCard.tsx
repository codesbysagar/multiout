import { Volume2, VolumeX, Headphones, AlertTriangle } from 'lucide-react';
import { OutputStats, PlaybackDevice } from '../types';

interface OutputDeviceCardProps {
  device: PlaybackDevice;
  stats?: OutputStats;
  running: boolean;
  onToggleEnabled: (id: string, enabled: boolean) => void;
  onVolumeChange: (id: string, db: number) => void;
  onToggleMuted: (id: string, muted: boolean) => void;
  onDelayChange: (id: string, delayMs: number) => void;
}

function formatDb(db: number): string {
  if (db <= -59.5) return '-inf dB';
  if (Math.abs(db) < 0.05) return '0.0 dB';
  return db > 0 ? `+${db.toFixed(1)} dB` : `${db.toFixed(1)} dB`;
}

export function OutputDeviceCard({
  device,
  stats,
  running,
  onToggleEnabled,
  onVolumeChange,
  onToggleMuted,
  onDelayChange,
}: OutputDeviceCardProps) {
  const peak = running && device.enabled && !device.muted ? Math.min(1, Math.max(0, stats?.peak ?? 0)) : 0;
  const underruns = running && device.enabled ? (stats?.underruns ?? 0) : 0;

  // Convert linear peak [0..1] to perceptual percentage
  const meterPct = peak > 0.0001 ? Math.min(100, Math.pow(peak, 0.45) * 100) : 0;

  return (
    <div className={`output-card ${device.enabled ? 'enabled' : 'disabled'}`}>
      <div className="output-top">
        <div className="output-title-wrap">
          <div className="output-icon">
            <Headphones size={16} />
          </div>
          <div>
            <div className="output-name">{device.name}</div>
            {device.isDefault && <span className="default-tag">Default</span>}
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={device.enabled}
          className={`switch ${device.enabled ? 'on' : ''}`}
          onClick={() => onToggleEnabled(device.id, !device.enabled)}
          title={device.enabled ? 'Disable output' : 'Enable output'}
        >
          <span className="switch-thumb" />
        </button>
      </div>

      <div className="controls-grid">
        <div className="control-row">
          <div className="control-label">
            <button
              type="button"
              className={`mute-btn ${device.muted ? 'muted' : ''}`}
              onClick={() => onToggleMuted(device.id, !device.muted)}
              title={device.muted ? 'Unmute output' : 'Mute output'}
            >
              {device.muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <span>Gain</span>
          </div>

          <input
            type="range"
            className="range-input"
            min={-60}
            max={12}
            step={0.5}
            value={device.volumeDb}
            onChange={(e) => onVolumeChange(device.id, parseFloat(e.target.value))}
          />

          <span
            className="control-value"
            title="Click to reset to 0.0 dB"
            onClick={() => onVolumeChange(device.id, 0)}
          >
            {device.muted ? 'MUTED' : formatDb(device.volumeDb)}
          </span>
        </div>

        <div className="control-row">
          <div className="control-label">
            <span>Delay</span>
          </div>

          <input
            type="range"
            className="range-input"
            min={0}
            max={300}
            step={1}
            value={device.delayMs}
            onChange={(e) => onDelayChange(device.id, parseInt(e.target.value, 10))}
          />

          <span
            className="control-value"
            title="Click to reset to 0 ms"
            onClick={() => onDelayChange(device.id, 0)}
          >
            {device.delayMs} ms
          </span>
        </div>
      </div>

      <div className="meter-row">
        <div className="meter-track">
          <div className="meter-fill" style={{ width: `${meterPct}%` }} />
        </div>
        {underruns > 0 && (
          <span className="underrun-badge" title="Audio buffer underruns">
            <AlertTriangle size={11} />
            <span>{underruns}</span>
          </span>
        )}
      </div>
    </div>
  );
}
