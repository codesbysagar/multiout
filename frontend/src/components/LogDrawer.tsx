import { useEffect, useRef, useState } from 'react';
import { Terminal, Trash2, ChevronDown, ChevronUp } from 'lucide-react';

interface LogDrawerProps {
  logs: string[];
  onClear: () => void;
}

function classifyLog(line: string): string {
  if (line.includes('[Error]')) return 'tag-error';
  if (line.includes('[Warning]')) return 'tag-warn';
  if (line.includes('[Engine]')) return 'tag-engine';
  if (line.includes('[Audio]')) return 'tag-audio';
  return '';
}

export function LogDrawer({ logs, onClear }: LogDrawerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!collapsed && bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [logs, collapsed]);

  return (
    <section className="log-drawer">
      <div
        className={`log-header ${collapsed ? 'collapsed' : ''}`}
        onClick={() => setCollapsed((c) => !c)}
      >
        <div className="log-title">
          <Terminal size={14} />
          <span>Execution Logs</span>
          <span className="count-badge">{logs.length}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="mini-btn"
            onClick={(e) => {
              e.stopPropagation();
              onClear();
            }}
          >
            <Trash2 size={12} />
            <span>Clear</span>
          </button>
          {collapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </div>
      </div>

      {!collapsed && (
        <div className="log-body" ref={bodyRef}>
          {logs.length === 0 ? (
            <div style={{ color: 'var(--text-muted)' }}>No logs recorded yet.</div>
          ) : (
            logs.map((line, i) => (
              <div key={i} className={`log-line ${classifyLog(line)}`}>
                {line}
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
