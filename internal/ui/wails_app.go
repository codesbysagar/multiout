package ui

import (
	"context"
	"runtime"

	wailsruntime "github.com/wailsapp/wails/v2/pkg/runtime"

	"multiout/internal/engine"
)

// CaptureDeviceDTO represents an input capture source for the frontend.
type CaptureDeviceDTO struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	IsDefault bool   `json:"isDefault"`
	Selected  bool   `json:"selected"`
}

// PlaybackDeviceDTO represents an output playback device and its persisted config.
type PlaybackDeviceDTO struct {
	ID        string  `json:"id"`
	Name      string  `json:"name"`
	IsDefault bool    `json:"isDefault"`
	Enabled   bool    `json:"enabled"`
	VolumeDB  float64 `json:"volumeDb"`
	Muted     bool    `json:"muted"`
	DelayMs   int     `json:"delayMs"`
}

// OutputStatsDTO represents real-time audio meter and buffer health metrics.
type OutputStatsDTO struct {
	ID        string  `json:"id"`
	Peak      float32 `json:"peak"`
	Underruns uint64  `json:"underruns"`
	Overruns  uint64  `json:"overruns"`
	Enabled   bool    `json:"enabled"`
}

// StatusEventDTO represents a streaming status update pushed to the frontend.
type StatusEventDTO struct {
	Running bool   `json:"running"`
	Status  string `json:"status"`
	IsError bool   `json:"isError"`
}

// AppState is the complete snapshot returned to the frontend on load or refresh.
type AppState struct {
	Running           bool                `json:"running"`
	OS                string              `json:"os"`
	ThemeMode         string              `json:"themeMode"`
	HasVirtualSink    bool                `json:"hasVirtualSink"`
	VirtualSinkName   string              `json:"virtualSinkName"`
	CaptureDevices    []CaptureDeviceDTO  `json:"captureDevices"`
	SelectedCaptureID string              `json:"selectedCaptureId"`
	PlaybackDevices   []PlaybackDeviceDTO `json:"playbackDevices"`
	Logs              []string            `json:"logs"`
}

// App is the Wails-bound application service bridging the UI and Controller.
type App struct {
	ctx  context.Context
	ctrl *Controller
}

// NewApp creates a new Wails App wrapper around Controller.
func NewApp(ctrl *Controller) *App {
	return &App{ctrl: ctrl}
}

// Startup is called when the Wails application starts.
func (a *App) Startup(ctx context.Context) {
	a.ctx = ctx

	a.ctrl.Logger.AddListener(func(line string) {
		if a.ctx != nil {
			wailsruntime.EventsEmit(a.ctx, "logs:append", line)
		}
	})
	a.ctrl.Logger.AddClearListener(func() {
		if a.ctx != nil {
			wailsruntime.EventsEmit(a.ctx, "logs:clear")
		}
	})
	a.ctrl.OnStatusChange = func(status string, isErr bool) {
		if a.ctx != nil {
			wailsruntime.EventsEmit(a.ctx, "status:change", StatusEventDTO{
				Running: a.ctrl.IsRunning(),
				Status:  status,
				IsError: isErr,
			})
		}
	}
	a.ctrl.OnStatsUpdate = func(states []engine.OutputDeviceState) {
		if a.ctx == nil {
			return
		}
		dtos := make([]OutputStatsDTO, 0, len(states))
		for _, s := range states {
			dtos = append(dtos, OutputStatsDTO{
				ID:        s.ID,
				Peak:      s.Peak,
				Underruns: s.Underruns,
				Overruns:  s.Overruns,
				Enabled:   s.Enabled,
			})
		}
		wailsruntime.EventsEmit(a.ctx, "stats:update", dtos)
	}

	_ = a.ctrl.RefreshDevices()
}

// Shutdown is called when the Wails application is closing.
func (a *App) Shutdown(ctx context.Context) {
	a.ctrl.Stop()
}

// GetAppState returns the current application state snapshot.
func (a *App) GetAppState() AppState {
	selectedCap := a.ctrl.SelectedCapture()
	capDevs := a.ctrl.CaptureDevices()
	capDTOs := make([]CaptureDeviceDTO, 0, len(capDevs))
	for _, d := range capDevs {
		capDTOs = append(capDTOs, CaptureDeviceDTO{
			ID:        d.ID,
			Name:      d.Name,
			IsDefault: d.IsDefault,
			Selected:  d.ID == selectedCap.ID,
		})
	}

	playDevs := a.ctrl.PlaybackDevices()
	playDTOs := make([]PlaybackDeviceDTO, 0, len(playDevs))
	for _, d := range playDevs {
		dcfg := a.ctrl.GetDeviceConfig(d.Name)
		playDTOs = append(playDTOs, PlaybackDeviceDTO{
			ID:        d.ID,
			Name:      d.Name,
			IsDefault: d.IsDefault,
			Enabled:   dcfg.Enabled,
			VolumeDB:  engine.GainToDB(dcfg.Volume),
			Muted:     dcfg.Muted,
			DelayMs:   dcfg.DelayMs,
		})
	}

	return AppState{
		Running:           a.ctrl.IsRunning(),
		OS:                runtime.GOOS,
		ThemeMode:         a.ctrl.ThemeMode(),
		HasVirtualSink:    a.ctrl.HasVirtualSink(),
		VirtualSinkName:   a.ctrl.VirtualSinkName(),
		CaptureDevices:    capDTOs,
		SelectedCaptureID: selectedCap.ID,
		PlaybackDevices:   playDTOs,
		Logs:              a.ctrl.Logger.AllLines(),
	}
}

// RefreshDevices re-enumerates audio devices and returns the updated state.
func (a *App) RefreshDevices() (AppState, error) {
	err := a.ctrl.RefreshDevices()
	if err == nil {
		a.ctrl.Logger.Log("[UI] Refreshed audio devices.")
	}
	return a.GetAppState(), err
}

// SelectCaptureDevice selects an input source by ID.
func (a *App) SelectCaptureDevice(id string) error {
	return a.ctrl.SetSelectedCaptureByID(id)
}

// Start begins multi-device audio streaming.
func (a *App) Start() error {
	return a.ctrl.Start()
}

// Stop stops multi-device audio streaming.
func (a *App) Stop() {
	a.ctrl.Stop()
}

// SetOutputEnabled enables or disables an output device.
func (a *App) SetOutputEnabled(id string, enabled bool) error {
	return a.ctrl.SetOutputEnabled(id, enabled)
}

// SetOutputVolumeDB sets an output device's volume in dB (-60 to +12).
func (a *App) SetOutputVolumeDB(id string, db float64) error {
	return a.ctrl.SetOutputVolumeDB(id, db)
}

// SetOutputMuted mutes or unmutes an output device.
func (a *App) SetOutputMuted(id string, muted bool) error {
	return a.ctrl.SetOutputMuted(id, muted)
}

// SetOutputDelay sets an output device's sync delay in ms (0-300).
func (a *App) SetOutputDelay(id string, delayMs int) error {
	return a.ctrl.SetOutputDelay(id, delayMs)
}

// SetThemeMode updates and persists the UI theme mode ("dark", "light", or "system").
func (a *App) SetThemeMode(mode string) {
	a.ctrl.SetThemeMode(mode)
}

// OpenSoundSettings opens the OS sound settings dialog.
func (a *App) OpenSoundSettings() error {
	return a.ctrl.OpenSoundSettings()
}

// OpenExternalURL opens a URL in the user's default browser.
func (a *App) OpenExternalURL(url string) {
	if a.ctx != nil {
		wailsruntime.BrowserOpenURL(a.ctx, url)
	}
}

// ClearLogs clears the execution log buffer.
func (a *App) ClearLogs() {
	a.ctrl.Logger.Clear()
}
