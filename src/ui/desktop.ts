import { useEffect, useRef, useState } from 'react'
import type { Library } from '../core/library'

export type WindowAction = 'ready' | 'minimize' | 'maximize' | 'close' | 'drag' | 'system-menu' | `resize-${'n'|'ne'|'e'|'se'|'s'|'sw'|'w'|'nw'}`
declare global {
  interface Window { vellaroDesktop?: { command: (action: WindowAction) => Promise<void> } }
}
/** No bridge is created for the HTML download, browser demo or product site. */
export function useDesktop(library: Library, notify: (message: string) => void) {
  const native = window.vellaroDesktop
  const [maximized, setMaximized] = useState(false)
  const closing = useRef(false)
  const notification = useRef(notify)
  notification.current = notify
  const command = (action: WindowAction) => {
    void native?.command(action).catch(() => notification.current('Die Fensteraktion konnte nicht ausgeführt werden. Alt+Leertaste öffnet das Windows-Fenstermenü.'))
  }
  useEffect(() => {
    if (!native) return
    const changed = (event: Event) => setMaximized(!!(event as CustomEvent<{maximized: boolean}>).detail?.maximized)
    const close = async () => {
      if (closing.current) return
      closing.current = true
      try {
        // Save current input synchronously to the journal first, then wait for
        // pending durable IDB writes. This covers the close button and Alt+F4.
        library.checkpoint()
        if (library.getState().save === 'saving') await new Promise<void>(resolve => {
          const done = () => { unsubscribe(); clearTimeout(timeout); resolve() }
          const timeout = setTimeout(done, 3000)
          const unsubscribe = library.subscribe(() => { if (library.getState().save !== 'saving') done() })
        })
        if (library.getState().save !== 'saved' && !window.confirm('Änderungen konnten noch nicht dauerhaft gespeichert werden. Trotzdem schließen? Du kannst abbrechen und zuerst eine JSON-Sicherung exportieren.')) return
        await native.command('close')
      } catch { notification.current('Das Fenster konnte nicht geschlossen werden. Bitte Arbeit als JSON sichern und erneut versuchen.') }
      finally { closing.current = false }
    }
    window.addEventListener('vellaro-window-state', changed)
    window.addEventListener('vellaro-close-request', close)
    void native.command('ready').catch(() => notification.current('Fenstersteuerung nicht bereit. Alt+Leertaste öffnet das Windows-Fenstermenü.'))
    return () => { window.removeEventListener('vellaro-window-state', changed); window.removeEventListener('vellaro-close-request', close) }
  }, [native, library])
  return { native: !!native, maximized, command, requestClose: () => window.dispatchEvent(new Event('vellaro-close-request')) }
}
