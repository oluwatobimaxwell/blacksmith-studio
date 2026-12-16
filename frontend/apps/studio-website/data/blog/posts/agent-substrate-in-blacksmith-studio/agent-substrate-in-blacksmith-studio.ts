import { Wallpaper } from '@/lib/backdrops'
import { type Post, PostCategory, PostDiagram, PostMark } from '../../post'
import { Term } from '../../term'

export const SUBSTRATE_POST: Post = {
  slug: 'agent-substrate-in-blacksmith-studio',
  title: 'How Blacksmith Studio keeps an agent’s work between runs',
  summary:
    'Why an AI agent’s computer is slow to start and costly to keep, the idea Google calls Agent Substrate, and how we built it into the studio: boxes that sleep instead of starting over.',
  category: PostCategory.Engineering,
  date: '2026-12-05',
  wallpaper: Wallpaper.Steel,
  mark: PostMark.Box,
  diagram: PostDiagram.BoxLifecycle,
  pattern:
    'The pattern is a stateful sandbox, which Google calls Agent Substrate. An agent’s box is suspended when it goes quiet, its computing power freed and its state kept, then resumed where it was instead of built again.',
  terms: [
    Term.Sandbox,
    Term.Container,
    Term.ColdStart,
    Term.DockerVolume,
    Term.ObjectStorage,
    Term.AuthenticatedEncryption,
    Term.PresignedUrl,
    Term.CheckpointRestore,
  ],
  figures: [],
  diagrams: [
    {
      id: PostDiagram.ColdStart,
      caption:
        'Every bar is time a fresh box spends downloading before the agent can write a line of code. A real project often needs several of them.',
    },
    {
      id: PostDiagram.Bursts,
      caption:
        'One ticket’s day. Kept running, the box holds the machine through every gap. Thrown away, every stretch of work starts with the downloads again. Suspended, the gaps cost nothing and work resumes within a second.',
    },
    {
      id: PostDiagram.BoxVolume,
      caption:
        'Suspending a box removes only the top layer. Everything the agent built up is on the volume underneath, which stays where it is.',
    },
    {
      id: PostDiagram.ArchiveStream,
      caption:
        'Packing, compressing and sealing happen as one stream, so the server never holds a second copy. The backend hands over only a key for this box and a link for this one file.',
    },
    {
      id: PostDiagram.BaseStart,
      caption:
        'A new ticket’s box restores the project base, fetches the latest commits and is ready, instead of installing everything from scratch.',
    },
    {
      id: PostDiagram.Toolchains,
      caption:
        'One copy of each tool per server. The launcher installs what is missing; boxes can read it but never change it.',
    },
  ],
}
