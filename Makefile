.PHONY: test vet list tone capture-play sink-play build frontend run install deb exe installer win-install release-assets

VERSION ?= 1.2.0
DEB_NAME = multiout_linux_v$(VERSION)_amd64
WIN_EXE_NAME = multiout_windows_v$(VERSION)_amd64.exe

test:
	go test -race ./...

vet:
	go vet ./...

frontend:
	cd frontend && npm install && npm run build

build: frontend
	mkdir -p bin
	go build -tags desktop,production,webkit2_41 -o bin/multiout ./cmd/multiout

run: frontend
	go run -tags desktop,production,webkit2_41 ./cmd/multiout

install: build
	install -d $(HOME)/.local/bin
	install -m 755 bin/multiout $(HOME)/.local/bin/multiout
	install -d $(HOME)/.local/share/applications
	install -m 644 multiout.desktop $(HOME)/.local/share/applications/multiout.desktop
	install -d $(HOME)/.local/share/icons
	install -m 644 internal/ui/multiout-logo-rounded.png $(HOME)/.local/share/icons/multiout.png
	install -d $(HOME)/.local/share/icons/hicolor/512x512/apps
	install -m 644 internal/ui/multiout-logo-rounded.png $(HOME)/.local/share/icons/hicolor/512x512/apps/multiout.png
	@if command -v gtk-update-icon-cache >/dev/null 2>&1; then \
		gtk-update-icon-cache -f -t $(HOME)/.local/share/icons/hicolor 2>/dev/null || true; \
	fi
	@if command -v update-desktop-database >/dev/null 2>&1; then \
		update-desktop-database $(HOME)/.local/share/applications 2>/dev/null || true; \
	fi
	@echo "Installed multiout to $(HOME)/.local/bin and desktop launcher created with rounded logo!"

deb: build
	rm -rf build/deb/$(DEB_NAME)
	mkdir -p build/deb/$(DEB_NAME)/DEBIAN
	mkdir -p build/deb/$(DEB_NAME)/usr/bin
	mkdir -p build/deb/$(DEB_NAME)/usr/share/applications
	mkdir -p build/deb/$(DEB_NAME)/usr/share/icons/hicolor/512x512/apps
	mkdir -p build/deb/$(DEB_NAME)/usr/share/icons
	install -m 755 bin/multiout build/deb/$(DEB_NAME)/usr/bin/multiout
	install -m 644 multiout.desktop build/deb/$(DEB_NAME)/usr/share/applications/multiout.desktop
	install -m 644 internal/ui/multiout-logo-rounded.png build/deb/$(DEB_NAME)/usr/share/icons/multiout.png
	install -m 644 internal/ui/multiout-logo-rounded.png build/deb/$(DEB_NAME)/usr/share/icons/hicolor/512x512/apps/multiout.png
	@echo "Package: multiout" > build/deb/$(DEB_NAME)/DEBIAN/control
	@echo "Version: $(VERSION)" >> build/deb/$(DEB_NAME)/DEBIAN/control
	@echo "Section: sound" >> build/deb/$(DEB_NAME)/DEBIAN/control
	@echo "Priority: optional" >> build/deb/$(DEB_NAME)/DEBIAN/control
	@echo "Architecture: amd64" >> build/deb/$(DEB_NAME)/DEBIAN/control
	@echo "Maintainer: Sagar <codesbysagar>" >> build/deb/$(DEB_NAME)/DEBIAN/control
	@echo "Depends: pipewire (>= 0.3), wireplumber, libwebkit2gtk-4.1-0 | libwebkit2gtk-4.0-37" >> build/deb/$(DEB_NAME)/DEBIAN/control
	@echo "Description: Simultaneous Multi-Device Audio Output" >> build/deb/$(DEB_NAME)/DEBIAN/control
	@echo " Play audio to multiple earphones simultaneously with drift compensation." >> build/deb/$(DEB_NAME)/DEBIAN/control
	dpkg-deb --build --root-owner-group build/deb/$(DEB_NAME) bin/$(DEB_NAME).deb
	@echo "Created Debian package: bin/$(DEB_NAME).deb"

exe: frontend
	@if ! command -v x86_64-w64-mingw32-gcc >/dev/null 2>&1; then \
		echo "Building with local gcc/go..."; \
		go build -tags desktop,production -ldflags="-H=windowsgui -s -w" -o bin/multiout.exe ./cmd/multiout; \
	else \
		mkdir -p bin; \
		CGO_ENABLED=1 GOOS=windows GOARCH=amd64 CC=x86_64-w64-mingw32-gcc go build -tags desktop,production -ldflags="-H=windowsgui -s -w" -o bin/multiout.exe ./cmd/multiout; \
	fi
	cp bin/multiout.exe bin/$(WIN_EXE_NAME)
	@echo "Created Windows executables: bin/multiout.exe and bin/$(WIN_EXE_NAME)"

installer: exe
	@if command -v iscc >/dev/null 2>&1; then \
		iscc -DMyAppVersion=$(VERSION) installer/multiout.iss; \
		echo "Created Inno Setup installer: bin/multiout_windows_setup_v$(VERSION)_amd64.exe"; \
	elif [ -f "$$LOCALAPPDATA/Programs/Inno Setup 6/ISCC.exe" ]; then \
		"$$LOCALAPPDATA/Programs/Inno Setup 6/ISCC.exe" -DMyAppVersion=$(VERSION) installer/multiout.iss; \
		echo "Created Inno Setup installer: bin/multiout_windows_setup_v$(VERSION)_amd64.exe"; \
	elif [ -f "C:/Program Files (x86)/Inno Setup 6/ISCC.exe" ]; then \
		"C:/Program Files (x86)/Inno Setup 6/ISCC.exe" -DMyAppVersion=$(VERSION) installer/multiout.iss; \
		echo "Created Inno Setup installer: bin/multiout_windows_setup_v$(VERSION)_amd64.exe"; \
	elif command -v docker >/dev/null 2>&1; then \
		docker run --rm -v "$$(pwd):/work" amake/innosetup -DMyAppVersion=$(VERSION) installer/multiout.iss; \
		echo "Created Inno Setup installer via Docker: bin/multiout_windows_setup_v$(VERSION)_amd64.exe"; \
	else \
		echo "Inno Setup compiler (iscc) not found in PATH or standard directory."; \
		echo "Install Inno Setup from https://jrsoftware.org/isinfo.php to compile installer/multiout.iss"; \
	fi

release-assets: deb installer
	@echo "Built release assets for v$(VERSION):"
	@ls -lh bin/$(DEB_NAME).deb bin/$(WIN_EXE_NAME) bin/multiout_windows_setup_v$(VERSION)_amd64.exe

win-install: exe
	powershell -ExecutionPolicy Bypass -File ./scripts/install-windows.ps1

list:
	go run ./cmd/spike list

# usage: make tone A=0 B=1
tone:
	go run ./cmd/spike tone $(A) $(B)

# usage: make capture-play C=1 P=1
capture-play:
	go run ./cmd/spike capture-play $(C) $(P)

# usage: make sink-play DEVS="1 2"
sink-play:
	go run ./cmd/spike sink-play $(DEVS)
