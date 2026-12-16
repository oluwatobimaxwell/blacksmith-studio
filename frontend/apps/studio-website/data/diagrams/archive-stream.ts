import type { DiagramNode } from '@/data/diagrams/diagram-node'

/** What a suspended box's disk passes through on its way to the bucket, left to right, as one stream. */
export const ARCHIVE_STEPS: DiagramNode[] = [
  { title: 'Volume', detail: 'The box’s disk' },
  { title: 'Pack', detail: 'tar, as a stream' },
  { title: 'Compress', detail: 'zstd' },
  { title: 'Seal', detail: 'AES-256-GCM' },
  { title: 'Bucket', detail: 'Uploaded in parts' },
]

export const ARCHIVE_BACKEND: DiagramNode = { title: 'Studio backend', detail: 'Keeps every key' }

export const ARCHIVE_LABELS = {
  server: 'ON THE SERVER: NO ARCHIVE FILE IS EVER WRITTEN',
  key: 'The box’s own key',
  link: 'A link for one file, for ten minutes',
}
