import { Cpu, GitPullRequestArrow, Lock, UsersRound } from 'lucide-react'
import { Wallpaper } from '@/lib/backdrops'
import { WhyPart } from './why-part'
import type { Benefit } from './benefit'

/** What a team gets, in the order a team weighs it. */
export const BENEFITS: Benefit[] = [
  {
    part: WhyPart.Ships,
    title: 'Your team ships more.',
    body: 'An AI agent takes each ticket from plan to pull request.',
    icon: GitPullRequestArrow,
    wallpaper: Wallpaper.Violet,
  },
  {
    part: WhyPart.Friction,
    title: 'AI without the friction.',
    body: "The AI works inside the team's work, not apart from it.",
    icon: UsersRound,
    wallpaper: Wallpaper.Ember,
  },
  {
    part: WhyPart.DeepSeek,
    title: 'Runs on DeepSeek.',
    body: 'A low-cost model, doing the work of a giant one.',
    icon: Cpu,
    wallpaper: Wallpaper.Moss,
  },
  {
    part: WhyPart.Servers,
    title: 'Your code, your servers.',
    body: 'Your GitHub, your machines, your own AI key.',
    icon: Lock,
    wallpaper: Wallpaper.Ocean,
  },
]
