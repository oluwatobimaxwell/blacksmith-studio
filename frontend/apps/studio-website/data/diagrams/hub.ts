import type { DiagramNode } from '@/data/diagrams/diagram-node'

/** What a team brings to a self-hosted Blacksmith Studio. */
export const HUB_INPUTS: DiagramNode[] = [
  { title: 'GitHub', detail: 'Your code' },
  { title: 'DeepSeek', detail: 'Your AI key (or Claude, OpenAI)' },
  { title: 'Linux + Docker', detail: 'Your server' },
  { title: 'Storage bucket', detail: 'Amazon S3, R2 or MinIO' },
  { title: 'Firebase', detail: 'Your sign-in' },
  { title: 'SMTP', detail: 'Your email' },
  { title: 'A domain', detail: 'Optional, for HTTPS' },
]

/** What it makes from them. */
export const HUB_OUTPUTS: DiagramNode[] = [
  { title: 'Branches', detail: 'One for each ticket' },
  { title: 'Pull requests', detail: 'A person reviews each' },
  { title: 'Deploys', detail: 'To servers you own' },
]

/** What the studio is, in the middle. */
export const HUB_CENTRE: DiagramNode = { title: 'Blacksmith Studio', detail: 'On your server' }
