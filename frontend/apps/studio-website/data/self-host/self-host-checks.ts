import { Wallpaper } from '@/lib/backdrops'
import { MediaKind } from '@/data/media/feature-media'
import { Shot } from '@/data/media/shots'
import type { FeaturePart } from '@/data/features/pages'

/** The part of the self-host page about the setup page's checks, laid out as a feature page's part. */
export const SELF_HOST_CHECKS_PART: FeaturePart = {
  id: 'checks',
  title: 'Every check says how to fix it.',
  body: 'The setup page checks the running instance: its database, queues, storage, sandboxes and keys. Each check says what it found, what it means and how to fix it, in plain words. Setup cannot finish while a required check fails.',
  points: [
    {
      title: 'Required or recommended',
      body: 'A required check holds setup; a recommended one names the feature that is off without it.',
    },
    {
      title: 'Checked again at the end',
      body: 'Finishing runs every required check once more before the instance opens.',
    },
    { title: 'Kept after setup', body: 'The admin sees the same checks, live, on the instance’s health page.' },
  ],
  picture: {
    media: {
      kind: MediaKind.Screenshot,
      shows: "The setup page's system check: every group passed but one, opened to its fix.",
      shot: Shot.SetupCheck,
    },
    wallpaper: Wallpaper.Ocean,
  },
}
