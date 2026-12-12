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
	w := webview.NewWithOptions(webview.WebViewOptions{DataPath: filepath.Join(data, "WebView2"), AutoFocus: true, WindowOptions: webview.WindowOptions{Title: "Vellaro – Raum für deine Gedanken", Width: 1440, Height: 960, Center: true}})
	if w == nil {
		message("Vellaro – WebView2 fehlt", "Zum Start wird Microsoft Edge WebView2 Runtime benötigt. Auf Windows 11 ist sie in der Regel vorhanden.\n\nDownload: https://developer.microsoft.com/microsoft-edge/webview2/\n\nAlternativ kannst du Vellaro.html direkt in Edge oder Chrome öffnen.", 0x10)
		return
	}
	defer w.Destroy()
	// A stable local origin preserves IndexedDB across launches and updates.
	fileURL := (&url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(path)}).String()
	w.Navigate(fileURL)
	w.Run()
}
