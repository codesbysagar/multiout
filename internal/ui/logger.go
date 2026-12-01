package ui

import (
	"fmt"
	"sync"
	"time"
)

// ExecutionLogger manages an in-memory ring buffer of timestamped log messages.
type ExecutionLogger struct {
	mu             sync.Mutex
	lines          []string
	maxLines       int
	listeners      []func(line string)
	clearListeners []func()
}

// NewExecutionLogger creates a thread-safe execution logger.
func NewExecutionLogger(maxLines int) *ExecutionLogger {
	if maxLines <= 0 {
		maxLines = 300
	}
	return &ExecutionLogger{
		lines:    make([]string, 0, maxLines),
		maxLines: maxLines,
	}
}

// Log appends a new formatted log line with a high-precision timestamp.
func (l *ExecutionLogger) Log(format string, args ...any) {
	msg := fmt.Sprintf(format, args...)
	timestamp := time.Now().Format("15:04:05.000")
	line := fmt.Sprintf("[%s] %s", timestamp, msg)

	l.mu.Lock()
	if len(l.lines) >= l.maxLines {
		l.lines = l.lines[1:]
	}
	l.lines = append(l.lines, line)
	listeners := make([]func(string), len(l.listeners))
	copy(listeners, l.listeners)
	l.mu.Unlock()

	for _, listener := range listeners {
		listener(line)
	}
}

// Clear clears all stored logs and informs listeners.
func (l *ExecutionLogger) Clear() {
	l.mu.Lock()
	l.lines = nil
	clearListeners := make([]func(), len(l.clearListeners))
	copy(clearListeners, l.clearListeners)
	l.mu.Unlock()

	for _, fn := range clearListeners {
		fn()
	}
}

// AddListener registers a callback invoked for every new log line.
func (l *ExecutionLogger) AddListener(fn func(string)) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.listeners = append(l.listeners, fn)
}

// AddClearListener registers a callback for clear events.
func (l *ExecutionLogger) AddClearListener(fn func()) {
	l.mu.Lock()
	defer l.mu.Unlock()
	l.clearListeners = append(l.clearListeners, fn)
}

// AllLines returns a copy of all current lines in chronological order.
func (l *ExecutionLogger) AllLines() []string {
	l.mu.Lock()
	defer l.mu.Unlock()
	out := make([]string, len(l.lines))
	copy(out, l.lines)
	return out
}
