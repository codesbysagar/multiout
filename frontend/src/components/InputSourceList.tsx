import { Mic, CheckCircle2, ExternalLink, Sliders, Lightbulb } from 'lucide-react';
import { CaptureDevice } from '../types';

interface InputSourceListProps {
  devices: CaptureDevice[];
  os: string;
  virtualSinkName: string;
  onSelect: (id: string) => void;
  onOpenSoundSettings: () => void;
  onOpenUrl: (url: string) => void;
}

export function InputSourceList({
  devices,
  os,
  virtualSinkName,
  onSelect,
  onOpenSoundSettings,
  onOpenUrl,
}: InputSourceListProps) {
  return (
    <section className="pane">
      <div className="pane-header">
        <div className="pane-title-group">
          <div className="pane-title">
            <Mic size={15} />
            <span>Input Source</span>
          </div>
          <div className="pane-subtitle">Select one capture or monitor stream</div>
        </div>
        <span className="count-badge">{devices.length}</span>
      </div>

      {os === 'windows' && (
        <div className={`sink-banner ${virtualSinkName ? 'active' : ''}`}>
          {virtualSinkName ? (
            <>
              <div className="sink-banner-title">
                <CheckCircle2 size={14} />
                <span>Virtual Sink: {virtualSinkName}</span>
              </div>
              <div className="sink-banner-desc">
                Set this as Windows Default Output in Sound Settings to route all PC audio without dual voice.
              </div>
              <div className="sink-banner-actions">
                <button className="mini-btn" onClick={onOpenSoundSettings} type="button">
                  <Sliders size={12} />
                  <span>Sound Settings</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="sink-banner-title">
                <Lightbulb size={14} />
                <span>Windows Audio Routing Tip</span>
              </div>
              <div className="sink-banner-desc">
                Install a Virtual Audio Cable (e.g. VB-Cable) to avoid dual-playback echo on your default speaker.
              </div>
              <div className="sink-banner-actions">
                <button
                  className="mini-btn"
                  onClick={() => onOpenUrl('https://vb-audio.com/Cable/')}
                  type="button"
                >
                  <ExternalLink size={12} />
                  <span>Get VB-Cable</span>
                </button>
                <button className="mini-btn" onClick={onOpenSoundSettings} type="button">
                  <Sliders size={12} />
                  <span>Sound Settings</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="pane-scroll">
        {devices.length === 0 ? (
          <div className="empty-state">
            <Mic size={24} />
            <div>No capture or monitor devices detected.</div>
          </div>
        ) : (
          devices.map((dev) => (
            <button
              key={dev.id}
              type="button"
              className={`source-card ${dev.selected ? 'selected' : ''}`}
              onClick={() => onSelect(dev.id)}
            >
              <div className="radio-ring">
                <div className="radio-dot" />
              </div>
              <div className="source-info">
                <div className="source-name">{dev.name}</div>
                {dev.isDefault && <span className="default-tag">Default</span>}
              </div>
            </button>
          ))
        )}
      </div>
    </section>
  );
}
