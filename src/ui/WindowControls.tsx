import { Copy, Minus, Square, X } from 'lucide-react'
import type { WindowAction } from './desktop'
export function WindowControls({ maximized, command, onClose }: { maximized: boolean; command: (action: WindowAction) => void; onClose: () => void }) {
  return <div className="window-controls" role="group" aria-label="Fenstersteuerung">
    <button title="Fenster minimieren" aria-label="Fenster minimieren" onClick={() => command('minimize')}><Minus size={15}/></button>
    <button title={maximized ? 'Fenster wiederherstellen' : 'Fenster maximieren'} aria-label={maximized ? 'Fenster wiederherstellen' : 'Fenster maximieren'} onClick={() => command('maximize')}>{maximized ? <Copy size={13}/> : <Square size={13}/>}</button>
    <button className="window-close" title="Fenster schließen (Alt+F4)" aria-label="Fenster schließen" onClick={onClose}><X size={17}/></button>
  </div>
}
