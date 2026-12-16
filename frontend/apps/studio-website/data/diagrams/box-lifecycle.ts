import type { DiagramNode } from '@/data/diagrams/diagram-node'

/** Where an agent's box can be, left to right: where a new one starts, at work, paused on its server, put away. */
export const BOX_STATES: { label: string; node: DiagramNode }[] = [
  { label: 'WHERE IT STARTS', node: { title: 'Project base', detail: 'Default branch, installed' } },
  { label: 'AT WORK', node: { title: 'Running box', detail: 'A container on its volume' } },
  { label: 'IDLE AN HOUR', node: { title: 'Suspended', detail: 'Container gone, disk kept' } },
  { label: 'IDLE A DAY', node: { title: 'Archived', detail: 'Sealed, in the bucket' } },
]

/** The two ways back to work, under the lines that take them. */
export const BOX_RETURNS = { resume: 'Resume: about a second', restore: 'Restore: as fast as it downloads' }
