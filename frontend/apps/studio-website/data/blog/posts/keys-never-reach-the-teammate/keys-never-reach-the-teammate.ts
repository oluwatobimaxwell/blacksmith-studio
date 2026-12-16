import { Wallpaper } from '@/lib/backdrops'
import { type Post, PostCategory, PostDiagram, PostMark } from '../../post'
import { Term } from '../../term'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'

export const KEYS_POST: Post = {
  slug: 'keys-never-reach-the-teammate',
  title: 'How AI agents work without holding your credentials',
  summary:
    'An AI agent clones, pushes and calls your tools without ever holding a credential. How the gates around it keep every key on the studio side.',
  category: PostCategory.Engineering,
  date: '2026-12-02',
  wallpaper: Wallpaper.Violet,
  mark: PostMark.Key,
  diagram: PostDiagram.Keys,
  pattern:
    'The pattern is credential brokering. The workload runs sandboxed with no secrets, and a broker adds a short-lived, scoped credential to each request on its way out: least privilege and zero trust, applied to an AI agent.',
  terms: [
    Term.LeastPrivilege,
    Term.ZeroTrust,
    Term.SecretsManagement,
    Term.Container,
    Term.EgressFiltering,
    Term.ProxyServer,
    Term.AccessToken,
    Term.ProtectedBranches,
    Term.Ssrf,
    Term.AuditTrail,
  ],
  figures: [
    {
      id: 'session',
      media: {
        kind: MediaKind.Screenshot,
        shows: "An agent's session: the commands it runs in its own container, shown as they run.",
        shot: Shot.CommandOutput,
      },
      title: 'Tickets',
      caption: 'Inside a session: every command the agent runs in its container is shown on the ticket as it runs.',
    },
    {
      id: 'connector',
      media: {
        kind: MediaKind.Video,
        shows: 'An agent reading a failing webhook in Sentry through a connector.',
        video: Video.SentryCall,
      },
      title: 'Connectors',
      caption:
        'An agent reads a failing webhook in Sentry. The studio adds the key on the way out, so the agent never holds it.',
    },
  ],
}
