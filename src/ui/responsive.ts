import { useEffect, useState } from 'react'
/** CSS pixels account for Windows display scaling and browser zoom as well. */
export const compactQuery = '(max-width: 1399px)'
export function useCompact() {
  const [compact, setCompact] = useState(() => window.matchMedia(compactQuery).matches)
  useEffect(() => {
    const media = window.matchMedia(compactQuery)
    const change = () => setCompact(media.matches)
    media.addEventListener('change', change)
    change()
    return () => media.removeEventListener('change', change)
  }, [])
  return compact
}
