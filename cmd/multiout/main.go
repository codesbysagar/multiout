package main

import (
	"log"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
	"github.com/wailsapp/wails/v2/pkg/options/linux"
	"github.com/wailsapp/wails/v2/pkg/options/windows"

	"multiout/frontend"
	"multiout/internal/audio"
	"multiout/internal/config"
	"multiout/internal/engine"
	"multiout/internal/ui"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Printf("warn: failed to load config: %v", err)
	}

	be, err := audio.NewMalgoBackend()
	if err != nil {
		log.Fatalf("audio backend init failed: %v", err)
	}
	defer be.Close()

	eng := engine.NewEngine(be, audio.Config{SampleRate: 48000, Channels: 2})
	defer eng.Close()

	sinkMgr := audio.NewVirtualSinkManager()
	// Clean up any leftover virtual sink from past crashes
	_ = sinkMgr.CleanupStale()
	defer func() {
		_ = sinkMgr.Restore()
	}()

	ctrl := ui.NewController(be, eng, sinkMgr, cfg)
	app := ui.NewApp(ctrl)

	err = wails.Run(&options.App{
		Title:     "Multiout",
		Width:     1080,
		Height:    760,
		MinWidth:  860,
		MinHeight: 600,
		AssetServer: &assetserver.Options{
			Assets: frontend.Assets,
		},
		BackgroundColour: &options.RGBA{R: 11, G: 15, B: 23, A: 255},
		OnStartup:        app.Startup,
		OnShutdown:       app.Shutdown,
		Bind: []interface{}{
			app,
		},
		Linux: &linux.Options{
			Icon: ui.LogoPNG,
		},
		Windows: &windows.Options{
			WebviewIsTransparent: false,
			WindowIsTranslucent:  false,
			Theme:                windows.SystemDefault,
		},
	})
	if err != nil {
		log.Fatalf("wails run failed: %v", err)
	}
}
