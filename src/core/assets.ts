import alps from '../assets/alpen.jpg?inline'
import type { Block, Snapshot } from './document'
import type { Database } from './storage'

const images = new Map([['asset:alpen', alps]])
export const imageUrl = (ref: string) => images.get(ref) || ''
let database: Database | undefined
export async function initAssets(db: Database) {
  database = db
  let cursor = await db.transaction('assets').store.openCursor()
  while (cursor) {
    images.set(cursor.key, cursor.value)
    cursor = await cursor.continue()
  }
}
export function asDataURL(data: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(data)
  })
}
export async function storeImage(data: string) {
  if (!/^data:image\/(?:jpeg|png|webp|gif);base64,[a-zA-Z0-9+/]+=*$/.test(data) || data.length > 20_000_000) {
    throw new Error('Bitte ein PNG-, JPEG-, WebP- oder GIF-Bild unter 15 MB wählen.')
  }
  if (data === alps) return 'asset:alpen'
  const image = new Image()
  image.src = data
  await image.decode()
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data))
  const key = 'asset:' + Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
  if (!images.has(key)) {
    await database?.put('assets', data, key)
    images.set(key, data)
  }
  return key
}
export function collectImages(snapshot: Snapshot) {
  const assets: Record<string, string> = {}
  function visit(block: Block) {
    if (block.type === 'image' && block.attrs?.src) {
      assets[block.attrs.src] = imageUrl(block.attrs.src)
    }
    block.content?.forEach(visit)
  }
  snapshot.content.forEach(visit)
  return assets
}
