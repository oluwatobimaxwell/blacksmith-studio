import { Building2, Cloud, Server } from 'lucide-react'
import { Wallpaper } from '@/lib/backdrops'
import { Path } from '@/lib/paths'
import { APP_URL } from '@/lib/site-meta'
import type { Way } from './way'

/** The three ways, in the order a team usually weighs them. */
export const WAYS: Way[] = [
  {
    name: 'Cloud',
    status: 'Available now',
    isLive: true,
    body: 'Use the studio at app.theblacksmith.studio. Nothing to install: sign up, make a workspace and invite your team.',
    icon: Cloud,
    wallpaper: Wallpaper.Violet,
    action: { label: 'Get started', href: APP_URL },
  },
  {
    name: 'Self-hosted',
    status: 'Free, at launch',
    isLive: false,
    body: 'Run it yourself, on your own machine or a cloud server of yours, with your own AI key. Your code never leaves it.',
    icon: Server,
    wallpaper: Wallpaper.Ocean,
    action: { label: 'How self-hosting works', href: Path.SelfHost },
  },
  {
    name: 'Dedicated',
    status: 'Monthly',
    isLive: false,
    body: 'We set it up for you on a server just for your team, one you own or one of ours, and you pay us monthly.',
    icon: Building2,
    wallpaper: Wallpaper.Ember,
    action: { label: 'Talk to us', href: Path.Dedicated },
  },
]
