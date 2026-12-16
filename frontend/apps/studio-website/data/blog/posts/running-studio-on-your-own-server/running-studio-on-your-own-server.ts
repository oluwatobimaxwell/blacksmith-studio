import { Wallpaper } from '@/lib/backdrops'
import { type Post, PostCategory, PostDiagram, PostMark } from '../../post'
import { Term } from '../../term'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'

export const SELF_HOST_POST: Post = {
  slug: 'running-studio-on-your-own-server',
  title: 'Running Blacksmith Studio on your own server',
  summary:
    'What the free self-hosted edition will require, how installation and setup work, and what it takes to keep it running.',
  category: PostCategory.Guides,
  date: '2026-12-02',
  wallpaper: Wallpaper.Ocean,
  mark: PostMark.Server,
  diagram: PostDiagram.SelfHost,
  pattern:
    'The pattern is a self-hosted service. You bring the infrastructure and the accounts, the software runs in containers on a server you control, and nothing reports back.',
  terms: [
    Term.SelfHosting,
    Term.Container,
    Term.DockerCompose,
    Term.ObjectStorage,
    Term.Smtp,
    Term.Https,
    Term.SemanticVersioning,
    Term.HealthCheck,
    Term.Backup,
  ],
  figures: [
    {
      id: 'setup',
      media: { kind: MediaKind.Screenshot, shows: "The setup page's system check.", shot: Shot.SetupCheck },
      title: 'Setup',
      caption:
        "The setup page's system check, as designed for the self-hosted release: what each check found, and how to fix it.",
    },
  ],
}
