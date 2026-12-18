import { fileNameParts } from './file-name-parts'
export type FileTypeKey =
  'pdf' | 'doc' | 'sheet' | 'slides' | 'image' | 'video' | 'audio' | 'code' | 'text' | 'archive' | 'other'

export interface FileType {
  key: FileTypeKey
  /** As a reader says it: "PDF", "Word", "Spreadsheet". */
  label: string
  /** The colour token it is drawn in. */
  color: string
}

const TYPES: Record<FileTypeKey, Omit<FileType, 'key'>> = {
  pdf: { label: 'PDF', color: 'danger' },
  doc: { label: 'Word', color: 'blue.400' },
  sheet: { label: 'Spreadsheet', color: 'success' },
  slides: { label: 'Slides', color: 'warning' },
  image: { label: 'Image', color: 'purple.400' },
  video: { label: 'Video', color: 'pink.400' },
  audio: { label: 'Audio', color: 'cyan.400' },
  code: { label: 'Code', color: 'ink.muted' },
  text: { label: 'Text', color: 'ink.muted' },
  archive: { label: 'Archive', color: 'ink.muted' },
  other: { label: 'File', color: 'ink.faint' },
}

const BY_EXTENSION: Record<string, FileTypeKey> = {
  pdf: 'pdf',
  doc: 'doc',
  docx: 'doc',
  odt: 'doc',
  rtf: 'doc',
  pages: 'doc',
  xls: 'sheet',
  xlsx: 'sheet',
  csv: 'sheet',
  tsv: 'sheet',
  ods: 'sheet',
  numbers: 'sheet',
  ppt: 'slides',
  pptx: 'slides',
  odp: 'slides',
  key: 'slides',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  svg: 'image',
  avif: 'image',
  heic: 'image',
  mp4: 'video',
  mov: 'video',
  webm: 'video',
  mkv: 'video',
  avi: 'video',
  mp3: 'audio',
  wav: 'audio',
  m4a: 'audio',
  ogg: 'audio',
  flac: 'audio',
  md: 'text',
  markdown: 'text',
  txt: 'text',
  log: 'text',
  zip: 'archive',
  tar: 'archive',
  gz: 'archive',
  rar: 'archive',
  '7z': 'archive',
  js: 'code',
  ts: 'code',
  tsx: 'code',
  jsx: 'code',
  py: 'code',
  rb: 'code',
  go: 'code',
  rs: 'code',
  java: 'code',
  json: 'code',
  yaml: 'code',
  yml: 'code',
  html: 'code',
  css: 'code',
  sql: 'code',
  sh: 'code',
}

function byMediaType(contentType: string): FileTypeKey | null {
  if (contentType === 'application/pdf') return 'pdf'
  if (contentType.startsWith('image/')) return 'image'
  if (contentType.startsWith('video/')) return 'video'
  if (contentType.startsWith('audio/')) return 'audio'
  if (contentType.includes('wordprocessingml') || contentType === 'application/msword') return 'doc'
  if (contentType.includes('spreadsheetml') || contentType === 'text/csv') return 'sheet'
  if (contentType.includes('presentationml')) return 'slides'
  if (contentType === 'application/zip') return 'archive'
  if (contentType.startsWith('text/')) return 'text'
  return null
}

/** What a file is, from its name first and its media type after: a renamed file says less than its extension does
 *  about what opens it, and the browser often sends a generic type. */
export function fileTypeOf(name: string, contentType = ''): FileType {
  const extension = fileNameParts(name).extension.toLowerCase()
  const key = BY_EXTENSION[extension] ?? byMediaType(contentType.toLowerCase()) ?? 'other'
  return { key, ...TYPES[key] }
}
