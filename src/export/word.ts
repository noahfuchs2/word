import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, ImageRun, PageBreak, AlignmentType, ExternalHyperlink } from 'docx'
import type { Block, Snapshot } from '../core/document'
import { imageUrl } from '../core/assets'
import { download } from './files'

export async function exportWord(snapshot: Snapshot) {
  function runs(b: Block): (TextRun | ExternalHyperlink)[] {
    if (b.type === 'hardBreak') return [new TextRun({ break: 1 })]
    if (b.type === 'text' || b.type === 'inlineMath') {
      const marks = b.marks || []
      const style = marks.find(m => m.type === 'textStyle')?.attrs
      const run = new TextRun({ text: b.text || b.attrs?.latex || '', bold: marks.some(m => m.type === 'bold'), italics: marks.some(m => m.type === 'italic'), strike: marks.some(m => m.type === 'strike'), underline: marks.some(m => m.type === 'underline') ? {} : undefined, color: style?.color?.replace('#', ''), font: style?.fontFamily, size: style?.fontSize ? parseFloat(style.fontSize) * 2 : undefined, superScript: marks.some(m => m.type === 'superscript'), subScript: marks.some(m => m.type === 'subscript') })
      const link = marks.find(m => m.type === 'link')?.attrs?.href
      return [link ? new ExternalHyperlink({ link, children: [run] }) : run]
    }
    return (b.content || []).flatMap(runs)
  }
  function blocks(content: Block[], depth = 0): (Paragraph | Table)[] {
    return content.flatMap((b): (Paragraph | Table)[] => {
      if (b.type === 'pageBreak') return [new Paragraph({ children: [new PageBreak()] })]
      if (b.type === 'image') {
        const src = imageUrl(b.attrs?.src)
        if (!src) return []
        const data = Uint8Array.from(atob(src.split(',')[1]), c => c.charCodeAt(0))
        const type = src.startsWith('data:image/png') ? 'png' : src.startsWith('data:image/gif') ? 'gif' : 'jpg'
        return [new Paragraph({ children: [new ImageRun({ data, type, transformation: { width: Math.min(620, b.attrs?.width || 620), height: b.attrs?.height || 207 } })] })]
      }
      if (b.type === 'table') return [new Table({ rows: (b.content || []).map(row => new TableRow({ children: (row.content || []).map(cell => new TableCell({ children: blocks(cell.content || []) })) })) })]
      if (['bulletList', 'orderedList', 'taskList'].includes(b.type || '')) return (b.content || []).flatMap((item, i) => blocks(item.content || [], depth + 1).map((p, j) => j === 0 && p instanceof Paragraph ? new Paragraph({ children: [new TextRun({ text: b.type === 'orderedList' ? `${i + 1}. ` : b.type === 'taskList' ? (item.attrs?.checked ? '☑ ' : '☐ ') : '• ' }), ...runs(item.content?.[0] || {})], indent: { left: depth * 360 + 360 } }) : p))
      if (['blockquote', 'listItem', 'taskItem'].includes(b.type || '')) return blocks(b.content || [], depth)
      const alignment = b.attrs?.textAlign === 'center' ? AlignmentType.CENTER : b.attrs?.textAlign === 'right' ? AlignmentType.RIGHT : b.attrs?.textAlign === 'justify' ? AlignmentType.JUSTIFIED : AlignmentType.LEFT
      const headings = [HeadingLevel.TITLE, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3]
      return [new Paragraph({ children: runs(b), heading: b.type === 'heading' ? headings[(b.attrs?.level || 1) - 1] : undefined, alignment, spacing: { after: 180, line: Math.round(240 * snapshot.page.lineHeight) } })]
    })
  }
  const p = snapshot.page
  const sizes = { A4: [11906, 16838], A5: [8391, 11906], Letter: [12240, 15840] }
  const [w, h] = sizes[p.size]
  const doc = new Document({ creator: 'Vellaro', title: snapshot.title, styles: { default: { document: { run: { font: p.font, size: p.fontSize * 2 } } } }, sections: [{ properties: { page: { size: { width: p.landscape ? h : w, height: p.landscape ? w : h }, margin: { top: p.margin * 56.7, bottom: p.margin * 56.7, left: p.margin * 56.7, right: p.margin * 56.7 } } }, children: blocks(snapshot.content) }] })
  download(await Packer.toBlob(doc), `${snapshot.title}.docx`)
}
