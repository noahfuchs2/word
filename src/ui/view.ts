import { useEffect, useState } from 'react'
export interface ViewSettings { left: boolean; history: boolean; ribbon: boolean; focus: boolean }
const defaults: ViewSettings = { left: true, history: true, ribbon: true, focus: false }
export function readView(): ViewSettings {
  try {
    const saved = JSON.parse(localStorage.getItem('vellaro:view') || '{}')
    return Object.fromEntries(Object.entries(defaults).map(([key, value]) => [key, typeof saved?.[key] === 'boolean' ? saved[key] : value])) as unknown as ViewSettings
  } catch { return { ...defaults } }
}
export function useView() {
  const [view, setView] = useState(readView)
  useEffect(() => { try { localStorage.setItem('vellaro:view', JSON.stringify(view)) } catch { /* Optional view preferences must not block editing. */ } }, [view])
  return [view, setView] as const
}
