import { Wallpaper } from '@/lib/backdrops'
import { HomeSection } from '@/lib/paths'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import { Video } from '@/data/media/videos'
import type { FeaturePage } from './feature-page'

export const CONNECTORS_PAGE: FeaturePage = {
  section: HomeSection.Connectors,
  slug: 'connectors',
  description:
    'Connect Linear, Sentry, Notion, Jira and any remote MCP server to your workspace, so the AI agent can use them mid-conversation without ever holding your keys.',
  next: HomeSection.Overview,
  parts: [
    {
      id: 'services',
      title: 'The services your team already uses.',
      body: 'Add a connector from the list, or connect any remote MCP server of your own over HTTPS.',
      points: [
        { title: 'Paste a key', body: 'Linear, Sentry, Supabase and Stripe.' },
        { title: 'Sign in', body: 'Notion, Vercel, Jira and Confluence, each person as themselves.' },
        { title: 'Nothing to set up', body: 'Context7 and DeepWiki, for the docs of the libraries you use.' },
      ],
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows: 'Adding a connector: the list of services, Linear picked, and its key pasted.',
          shot: Shot.AddConnector,
        },
        wallpaper: Wallpaper.Rose,
      },
    },
    {
      id: 'accounts',
      title: 'Each person acts as themselves.',
      body: 'A workspace admin adds a connector once. Where a service signs in, each member connects their own account, and the agent in their chat reaches only what that person can. A shared key is allowed, and labelled: everyone acts as one account. Each project turns on only the connectors it uses.',
      picture: {
        media: {
          kind: MediaKind.Screenshot,
          shows:
            "A project's connectors: two turned on, one with a shared key labelled, one waiting for you to sign in.",
          shot: Shot.ProjectConnectors,
        },
        wallpaper: Wallpaper.Steel,
      },
    },
    {
      id: 'in-chat',
      title: 'Used in the middle of a conversation.',
      body: "The agent in a ticket or a codebase chat calls a connector's tools as it works, such as reading a Sentry issue or a Linear ticket. Every call shows in the chat with the service's logo. Turn a tool off, and the agent never sees it.",
      picture: {
        media: {
          kind: MediaKind.Video,
          shows:
            "The agent reading a Sentry issue in the middle of a ticket, the call shown in the chat with Sentry's logo.",
          video: Video.SentryCall,
        },
        wallpaper: Wallpaper.Ember,
      },
    },
    {
      id: 'safe',
      title: 'Your keys never reach the agent.',
      body: 'The agent reaches a connector only through the studio, which adds the key or token to each call on its way out. Keys are sealed, a connector must be a public HTTPS address, and every call is recorded without what it carried. Turning a connector off stops it at once, even in the middle of a chat.',
    },
  ],
}
