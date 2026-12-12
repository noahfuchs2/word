//go:build windows

package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"syscall"
	"unsafe"

	webview "github.com/jchv/go-webview2"
)

var user32 = syscall.NewLazyDLL("user32.dll")
var comctl32 = syscall.NewLazyDLL("comctl32.dll")

func winCall(name string, args ...uintptr) uintptr {
	r, _, _ := user32.NewProc(name).Call(args...)
	return r
}

func cursorPosition() uintptr {
	var point struct{ X, Y int32 }
	winCall("GetCursorPos", uintptr(unsafe.Pointer(&point)))
	return uintptr(uint32(uint16(point.X)) | uint32(uint16(point.Y))<<16)
}

type nativeRect struct{ Left, Top, Right, Bottom int32 }
type monitorInfo struct {
	Size          uint32
	Monitor, Work nativeRect
	Flags         uint32
}

func configureChrome(w webview.WebView, fileURL string) error {
	hwnd := uintptr(w.Window())
	tokenBytes := make([]byte, 32)
	if _, err := rand.Read(tokenBytes); err != nil {
		return err
	}
	token := hex.EncodeToString(tokenBytes)
	var ready, allowClose bool
	state := func() {
		w.Eval(fmt.Sprintf(`window.dispatchEvent(new CustomEvent('vellaro-window-state',{detail:{maximized:%t}}))`, winCall("IsZoomed", hwnd) != 0))
	}
	callback := syscall.NewCallback(func(h, msg, wp, lp, id, data uintptr) uintptr {
		switch msg {
		case 0x0083: // WM_NCCALCSIZE: keep WS_THICKFRAME semantics, not the extra caption.
			if winCall("IsZoomed", h) != 0 {
				monitor := winCall("MonitorFromWindow", h, 2)
				info := monitorInfo{Size: uint32(unsafe.Sizeof(monitorInfo{}))}
				if winCall("GetMonitorInfoW", monitor, uintptr(unsafe.Pointer(&info))) != 0 {
					*(*nativeRect)(unsafe.Pointer(lp)) = info.Work
				}
			}
			return 0
		case 0x0010: // WM_CLOSE: include Alt+F4 in the application's save-status check.
			if ready && !allowClose {
				w.Eval(`window.dispatchEvent(new Event('vellaro-close-request'))`)
				return 0
			}
		case 0x0005: // WM_SIZE, including native Windows maximize/restore shortcuts.
			state()
		}
		result, _, _ := comctl32.NewProc("DefSubclassProc").Call(h, msg, wp, lp)
		return result
	})
	installed, _, err := comctl32.NewProc("SetWindowSubclass").Call(hwnd, callback, 1, 0)
	if installed == 0 {
		return fmt.Errorf("custom window frame: %v", err)
	}
	// Bind only a fixed set of window operations. A per-process capability is
	// injected solely into the exact local app URL, never into navigated pages.
	err = w.Bind("__vellaroWindowCommand", func(capability, command string) error {
		if capability != token {
			return errors.New("window command denied")
		}
		allowed := map[string]bool{"ready": true, "minimize": true, "maximize": true, "close": true, "drag": true, "system-menu": true, "resize-n": true, "resize-ne": true, "resize-e": true, "resize-se": true, "resize-s": true, "resize-sw": true, "resize-w": true, "resize-nw": true}
		if !allowed[command] {
			return errors.New("unknown window command")
		}
		w.Dispatch(func() {
			switch command {
			case "ready":
				ready = true
				state()
			case "minimize":
				winCall("ShowWindow", hwnd, 6)
			case "maximize":
				if winCall("IsZoomed", hwnd) != 0 {
					winCall("ShowWindow", hwnd, 9)
				} else {
					winCall("ShowWindow", hwnd, 3)
				}
				state()
			case "close":
				allowClose = true
				winCall("PostMessageW", hwnd, 0x0010, 0, 0)
			case "drag":
				winCall("ReleaseCapture")
				winCall("SendMessageW", hwnd, 0x00A1, 2, cursorPosition())
				state()
			case "system-menu": // Keyboard Alt+Space remains handled by Windows.
				winCall("PostMessageW", hwnd, 0x0112, 0xF100, 0x20)
			default:
				if winCall("IsZoomed", hwnd) != 0 {
					return
				}
				hit := map[string]uintptr{"resize-w": 10, "resize-e": 11, "resize-n": 12, "resize-nw": 13, "resize-ne": 14, "resize-s": 15, "resize-sw": 16, "resize-se": 17}[command]
				winCall("ReleaseCapture")
				winCall("SendMessageW", hwnd, 0x00A1, hit, cursorPosition())
			}
		})
		return nil
	})
	if err != nil {
		comctl32.NewProc("RemoveWindowSubclass").Call(hwnd, callback, 1)
		return err
	}
	urlJSON, _ := json.Marshal(fileURL)
	tokenJSON, _ := json.Marshal(token)
	w.Init(fmt.Sprintf(`(()=>{if(location.href!==%s||window.top!==window)return;const command=window.__vellaroWindowCommand;Object.defineProperty(window,'vellaroDesktop',{value:Object.freeze({command:action=>command(%s,action)}),writable:false,configurable:false});})();`, urlJSON, tokenJSON))
	winCall("SetWindowPos", hwnd, 0, 0, 0, 0, 0, 0x0027) // FRAMECHANGED | NOMOVE | NOSIZE | NOZORDER
	return nil
}
