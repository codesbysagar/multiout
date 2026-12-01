package ui

import (
	"testing"

	"multiout/internal/audio"
	"multiout/internal/config"
	"multiout/internal/engine"
)

func TestExecutionLogger(t *testing.T) {
	logger := NewExecutionLogger(10)
	logger.Log("Test log %d", 1)
	logger.Log("Test log %d", 2)

	lines := logger.AllLines()
	if len(lines) != 2 {
		t.Fatalf("expected 2 lines, got %d", len(lines))
	}
	if lines[0] == "" || lines[1] == "" {
		t.Errorf("expected non-empty lines, got %v", lines)
	}

	// Verify ring buffer capping
	for i := 3; i <= 15; i++ {
		logger.Log("Line %d", i)
	}
	lines = logger.AllLines()
	if len(lines) != 10 {
		t.Fatalf("expected 10 lines capped, got %d", len(lines))
	}
}

func TestControllerSourceSingleSelect(t *testing.T) {
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	fakeBe := audio.NewFakeBackend()
	cfg := config.NewDefaultConfig()
	eng := engine.NewEngine(fakeBe, audio.Config{SampleRate: 48000, Channels: 2})
	ctrl := NewController(fakeBe, eng, audio.NewVirtualSinkManager(), cfg)

	if err := ctrl.RefreshDevices(); err != nil {
		t.Fatalf("refresh devices failed: %v", err)
	}

	caps := ctrl.CaptureDevices()
	if len(caps) < 2 {
		t.Skip("not enough capture devices for test")
	}

	if err := ctrl.SetSelectedCaptureByID(caps[1].ID); err != nil {
		t.Fatalf("SetSelectedCaptureByID failed: %v", err)
	}

	if ctrl.SelectedCapture().ID != caps[1].ID {
		t.Errorf("expected selected capture %q, got %q", caps[1].ID, ctrl.SelectedCapture().ID)
	}
	if cfg.CaptureSource != caps[1].Name {
		t.Errorf("expected persisted CaptureSource %q, got %q", caps[1].Name, cfg.CaptureSource)
	}
}

func TestVirtualSinkExcludedFromPlayback(t *testing.T) {
	fakeBe := audio.NewFakeBackend()
	fakeBe.SetDevices(audio.Playback, []audio.Device{
		{ID: "dev:1", Name: "Ryzen Audio Controller", Kind: audio.Playback},
		{ID: "dev:2", Name: "Equinox Phobos", Kind: audio.Playback},
		{ID: "dev:3", Name: "Multiout Virtual Sink", Kind: audio.Playback},
		{ID: "dev:4", Name: "Null Output", Kind: audio.Playback},
	})

	cfg := config.NewDefaultConfig()
	eng := engine.NewEngine(fakeBe, audio.Config{SampleRate: 48000, Channels: 2})
	ctrl := NewController(fakeBe, eng, audio.NewVirtualSinkManager(), cfg)

	if err := ctrl.RefreshDevices(); err != nil {
		t.Fatalf("refresh devices failed: %v", err)
	}

	playDevs := ctrl.PlaybackDevices()
	if len(playDevs) != 2 {
		t.Fatalf("expected 2 playback devices, got %d", len(playDevs))
	}
	for _, d := range playDevs {
		if d.Name == "Multiout Virtual Sink" || d.Name == "Null Output" {
			t.Errorf("virtual sink %s should have been filtered out of playback devices", d.Name)
		}
	}
}

func TestThemeModeSwitching(t *testing.T) {
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	fakeBe := audio.NewFakeBackend()
	cfg := config.NewDefaultConfig()
	eng := engine.NewEngine(fakeBe, audio.Config{SampleRate: 48000, Channels: 2})
	ctrl := NewController(fakeBe, eng, audio.NewVirtualSinkManager(), cfg)

	if ctrl.ThemeMode() != "dark" {
		t.Errorf("expected default theme dark, got %v", ctrl.ThemeMode())
	}

	ctrl.SetThemeMode("light")
	if ctrl.ThemeMode() != "light" {
		t.Errorf("expected theme light, got %v", ctrl.ThemeMode())
	}
}
