import { Extension, Mark, Node, type Editor } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import { TextStyleKit } from '@tiptap/extension-text-style'
import TextAlign from '@tiptap/extension-text-align'
import Highlight from '@tiptap/extension-highlight'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import Image from '@tiptap/extension-image'
import { TaskList, TaskItem } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import { Mathematics } from '@tiptap/extension-mathematics'
import { Placeholder } from '@tiptap/extensions'
import { imageUrl } from '../core/assets'
import { Pagination } from './pagination'

const PageBreak = Node.create({
  name: 'pageBreak', group: 'block', atom: true, selectable: true,
  parseHTML: () => [{ tag: 'div[data-page-break]' }],
  renderHTML: () => ['div', { 'data-page-break': '', class: 'page-break', title: 'Seitenumbruch' }],
})
const Accent = Mark.create({
  name: 'accent', inclusive: false,
  parseHTML: () => [{ tag: 'span[data-accent]' }],
  renderHTML: () => ['span', { 'data-accent': '' }, 0],
})
const styles = Extension.create({
  name: 'blockStyle',
  addGlobalAttributes() {
    return [{ types: ['paragraph', 'heading'], attributes: {
      indent: {
        default: 0,
        parseHTML: e => +(e.dataset.indent || '0'),
        renderHTML: a => a.indent ? { 'data-indent': a.indent, style: `margin-left:${Math.min(8, +a.indent) * 18}px` } : {},
      },
      spacing: {
        default: null,
        parseHTML: e => e.dataset.spacing ? +e.dataset.spacing : null,
        renderHTML: a => a.spacing ? { 'data-spacing': a.spacing, style: `line-height:${+a.spacing}` } : {},
      },
    } }, { types: ['paragraph'], attributes: {
      variant: {
        default: null, keepOnSplit: false,
        parseHTML: e => e.dataset.variant || null,
        renderHTML: a => a.variant ? { 'data-variant': a.variant } : {},
      },
    } }]
  },
})
// Only render images from the local asset registry, never a remote URL from
// a pasted document. Node JSON stays small, even after hundreds of commits.
const StoredImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      src: {
        default: null,
        parseHTML: el => el.getAttribute('data-asset'),
        renderHTML: a => ({ src: imageUrl(a.src), 'data-asset': a.src }),
      },
      align: {
        default: 'center', parseHTML: el => el.dataset.align || 'center',
        renderHTML: a => ({ 'data-align': a.align }),
      },
    }
  },
  parseHTML: () => [{ tag: 'img[data-asset]' }],
  addInputRules: () => [],
})

export interface Formula { latex: string; block: boolean; pos?: number }
export const safeLink = (href: string) => /^(https?:\/\/|mailto:|tel:)/i.test(href) && !/[\u0000-\u001f\s]/.test(href)
export function extensions(onMath?: (value: Formula) => void) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4] },
      link: { openOnClick: false, defaultProtocol: 'https', isAllowedUri: href => safeLink(href) },
      undoRedo: { depth: 500, newGroupDelay: 500 },
    }),
    TextStyleKit.configure({ lineHeight: false, backgroundColor: false }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Highlight.configure({ multicolor: true }), Subscript, Superscript,
    StoredImage, TaskList, TaskItem.configure({ nested: true }),
    TableKit.configure({ table: { resizable: true, cellMinWidth: 30 } }),
    Mathematics.configure({
      katexOptions: { trust: false, maxExpand: 500, maxSize: 20, throwOnError: true },
      blockOptions: { onClick: (node, pos) => onMath?.({ block: true, latex: node.attrs.latex, pos }) },
      inlineOptions: { onClick: (node, pos) => onMath?.({ block: false, latex: node.attrs.latex, pos }) },
    }),
    styles, Accent, PageBreak, Pagination,
    Placeholder.configure({ placeholder: 'Beginne zu schreiben …', showOnlyCurrent: true }),
  ]
}
export function blockStyle(editor: Editor, attrs: Record<string, unknown>) {
  editor.chain().focus().updateAttributes('paragraph', attrs).updateAttributes('heading', attrs).run()
}
export function indent(editor: Editor, step: -1 | 1) {
  const item = editor.isActive('taskItem') ? 'taskItem' : 'listItem'
  if (editor.isActive(item)) {
    const chain = editor.chain().focus()
    if (step > 0) chain.sinkListItem(item).run()
    else chain.liftListItem(item).run()
  } else {
    const current = editor.state.selection.$from.parent.attrs.indent ?? 0
    blockStyle(editor, { indent: Math.min(8, Math.max(0, current + step)) })
  }
}
