//go:build windows

package main

import (
	"embed"
	"net/url"
	"os"
	"path/filepath"
	"syscall"
	"unsafe"

	webview "github.com/jchv/go-webview2"
)

//go:embed app.html
var files embed.FS

var appVersion = "dev"

func message(title, body string, flags uintptr) int32 {
	t, _ := syscall.UTF16PtrFromString(title)
	b, _ := syscall.UTF16PtrFromString(body)
	result, _, _ := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(b)), uintptr(unsafe.Pointer(t)), flags)
	return int32(result)
}
func main() {
	if len(os.Args) > 1 && os.Args[1] == "--uninstall" {
		uninstall()
		return
	}
	if len(installer) > 0 {
		install()
		return
	}
	data, err := os.UserCacheDir()
	if err != nil {
		message("Vellaro", err.Error(), 0x10)
		return
	}
	data = filepath.Join(data, "Vellaro")
	if err = os.MkdirAll(data, 0700); err != nil {
		message("Vellaro", err.Error(), 0x10)
		return
	}
	html, _ := files.ReadFile("app.html")
	path := filepath.Join(data, "app.html")
	if err = os.WriteFile(path, html, 0600); err != nil {
		message("Vellaro", err.Error(), 0x10)
		return
	}
	// Avoid opening a 1440px window outside a small laptop's work area.
	width, height := uint(1440), uint(960)
	if screen := winCall("GetSystemMetrics", 0); screen > 100 && uint(screen)-60 < width {
		width = uint(screen) - 60
	}
	if screen := winCall("GetSystemMetrics", 1); screen > 100 && uint(screen)-80 < height {
		height = uint(screen) - 80
	}
	w := webview.NewWithOptions(webview.WebViewOptions{DataPath: filepath.Join(data, "WebView2"), AutoFocus: true, WindowOptions: webview.WindowOptions{Title: "Vellaro – Raum für deine Gedanken", Width: width, Height: height, Center: true, IconId: 1}})
	if w == nil {
		message("Vellaro – WebView2 fehlt", "Zum Start wird Microsoft Edge WebView2 Runtime benötigt. Auf Windows 11 ist sie in der Regel vorhanden.\n\nDownload: https://developer.microsoft.com/microsoft-edge/webview2/\n\nAlternativ kannst du Vellaro.html direkt in Edge oder Chrome öffnen.", 0x10)
		return
	}
	defer w.Destroy()
	// A stable local origin preserves IndexedDB across launches and updates.
	fileURL := (&url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(path)}).String()
	w.SetSize(640, 480, webview.HintMin)
	// If custom chrome cannot initialize, retain the standard native title bar.
	if os.Getenv("VELLARO_NATIVE_TITLEBAR") != "1" {
		_ = configureChrome(w, fileURL)
	}
	w.Navigate(fileURL)
	w.Run()
}
