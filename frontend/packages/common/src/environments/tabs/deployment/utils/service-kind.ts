import {
  Boxes,
  Cog,
  Database,
  Globe,
  HardDrive,
  ListOrdered,
  Network,
  Play,
  Search,
  Server,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { RuntimeContainer } from '@blacksmith/api'

/** What a service is, as its card shows it: a glyph, the colour it is tinted in, and a word for it. */
export interface ServiceKind {
  icon: LucideIcon
  color: string
  label: string
}

interface KindRule extends ServiceKind {
  /** Words in its image or its name that say it is this kind. */
  words: string[]
}

// Most specific first, so a name like "api-db" reads as a database rather than an API.
const RULES: KindRule[] = [
  {
    label: 'Database',
    icon: Database,
    color: 'blue.400',
    words: ['postgres', 'mysql', 'mariadb', 'mongo', 'cockroach', 'timescale', 'db', 'database'],
  },
  { label: 'Cache', icon: Zap, color: 'red.400', words: ['redis', 'valkey', 'memcache', 'keydb', 'cache'] },
  {
    label: 'Queue',
    icon: ListOrdered,
    color: 'orange.400',
    words: ['rabbitmq', 'kafka', 'nats', 'sqs', 'queue', 'broker'],
  },
  {
    label: 'Search',
    icon: Search,
    color: 'teal.400',
    words: ['elasticsearch', 'opensearch', 'meilisearch', 'typesense', 'search'],
  },
  { label: 'Storage', icon: HardDrive, color: 'cyan.400', words: ['minio', 'storage', 's3', 'files'] },
  {
    label: 'Proxy',
    icon: Network,
    color: 'purple.400',
    words: ['nginx', 'caddy', 'traefik', 'haproxy', 'proxy', 'gateway'],
  },
  {
    label: 'Worker',
    icon: Cog,
    color: 'yellow.400',
    words: ['worker', 'celery', 'sidekiq', 'beat', 'scheduler', 'cron', 'consumer'],
  },
  { label: 'Job', icon: Play, color: 'ink.muted', words: ['migrate', 'migration', 'seed', 'setup', 'init', 'job'] },
  {
    label: 'Web',
    icon: Globe,
    color: 'green.400',
    words: ['web', 'frontend', 'client', 'app', 'ui', 'next', 'nuxt', 'vite'],
  },
  {
    label: 'API',
    icon: Server,
    color: 'brand',
    words: ['api', 'backend', 'server', 'django', 'rails', 'express', 'fastapi'],
  },
]

const OTHER: ServiceKind = { label: 'Service', icon: Boxes, color: 'ink.muted' }

/** The words a name or an image is made of: "ghcr.io/acme/api-worker:1.2" gives acme, api, worker and the rest. */
function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

/** What kind of service a container is, from its service's name first, then its image: a database, a cache, a web
 *  app, a worker and so on, or just a service when nothing says. */
export function serviceKind(container: Pick<RuntimeContainer, 'image' | 'service' | 'name'>): ServiceKind {
  // The name first: an image built from the project's own repository says nothing a name does not, while a name like
  // "main" on a postgres image falls through to the image.
  const sources = [wordsOf(container.service || container.name), wordsOf(container.image)]
  for (const words of sources) {
    const rule = RULES.find((each) => each.words.some((word) => words.includes(word)))
    if (rule) return { label: rule.label, icon: rule.icon, color: rule.color }
  }
  return OTHER
}
