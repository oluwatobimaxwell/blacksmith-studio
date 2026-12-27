import type { ConversationAttachment } from '../types'

export type AttachmentKind =
  'image' | 'video' | 'audio' | 'pdf' | 'word' | 'sheet' | 'slides' | 'html' | 'markdown' | 'code' | 'text' | 'other'

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogg)$/i
const AUDIO_EXT = /\.(mp3|wav|m4a|aac|flac|ogg)$/i
const PDF_EXT = /\.pdf$/i
const HTML_EXT = /\.(html?|xhtml)$/i
const MARKDOWN_EXT = /\.(md|markdown|mdx)$/i
const WORD_EXT = /\.docx$/i
const SHEET_EXT = /\.(xlsx|xlsm|xls|ods|csv|tsv)$/i
const SLIDES_EXT = /\.pptx$/i
const TEXT_EXT = /\.(txt|log|env|ini|conf)$/i

/** Filename extension → fenced-code language identifier. Used by the
 *  text viewer to drive syntax highlighting via the Markdown
 *  renderer's `language-*` className convention. */
const CODE_LANGUAGE_BY_EXT: Record<string, string> = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'jsx',
  ts: 'typescript',
  tsx: 'tsx',
  py: 'python',
  rb: 'ruby',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  swift: 'swift',
  c: 'c',
  h: 'c',
  cc: 'cpp',
  cpp: 'cpp',
  hpp: 'cpp',
  cs: 'csharp',
  php: 'php',
  xml: 'xml',
  css: 'css',
  scss: 'scss',
  sass: 'sass',
  json: 'json',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'toml',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  fish: 'bash',
  sql: 'sql',
  graphql: 'graphql',
  gql: 'graphql',
  dockerfile: 'docker',
}

/**
 * Decide how to render an attachment from its MIME type, with
 * filename extension as the fallback when the server didn't surface
 * a content type.
 */
export function getAttachmentKind(attachment: ConversationAttachment): AttachmentKind {
  const mime = (attachment.contentType ?? '').toLowerCase()
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('audio/')) return 'audio'
  if (mime === 'application/pdf') return 'pdf'
  if (mime.includes('wordprocessingml')) return 'word'
  if (mime.includes('spreadsheetml') || mime === 'application/vnd.ms-excel' || mime === 'text/csv') return 'sheet'
  if (mime.includes('presentationml')) return 'slides'
  if (mime === 'text/html') return 'html'
  if (mime === 'text/markdown') return 'markdown'

  const name = attachment.name ?? ''
  if (IMAGE_EXT.test(name)) return 'image'
  if (VIDEO_EXT.test(name)) return 'video'
  if (AUDIO_EXT.test(name)) return 'audio'
  if (PDF_EXT.test(name)) return 'pdf'
  if (WORD_EXT.test(name)) return 'word'
  if (SHEET_EXT.test(name)) return 'sheet'
  if (SLIDES_EXT.test(name)) return 'slides'
  if (HTML_EXT.test(name)) return 'html'
  if (MARKDOWN_EXT.test(name)) return 'markdown'
  if (codeLanguageFor(name)) return 'code'
  if (TEXT_EXT.test(name) || mime.startsWith('text/')) return 'text'

  return 'other'
}

/** Filename → language tag for fenced code blocks, or undefined if
 *  the extension isn't recognised as source code. */
export function codeLanguageFor(name: string): string | undefined {
  const ext = name.split('.').pop()?.toLowerCase()
  if (!ext) return undefined
  return CODE_LANGUAGE_BY_EXT[ext]
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const

export function formatBytes(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return ''
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024
    unit += 1
  }
  const rounded = value < 10 && unit > 0 ? value.toFixed(1) : Math.round(value)
  return `${rounded} ${UNITS[unit]}`
}

/** The URL to point an `<img>` or `<a href>` at — preferring the local
 *  preview while the upload is in flight, then the server URL. */
export function attachmentSrc(attachment: ConversationAttachment): string | undefined {
  return attachment.previewUrl ?? attachment.url
}

/** How many of a row's `count` files fit in `max` thumbnails, and how many the last one covers: 5 in 4 shows 4,
 *  the last one standing for 2. */
export function rowOverflow(count: number, max: number): { shown: number; more: number } {
  return count > max ? { shown: max, more: count - max + 1 } : { shown: count, more: 0 }
}
