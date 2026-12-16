import { Wallpaper } from '@/lib/backdrops'
import type { Point } from '@/data/shared/point'

/** The model the studio runs on, and why a low-cost one does the work here. */
export const MODEL_BENEFIT = {
  eyebrow: 'Runs on DeepSeek',
  title: 'A low-cost model that works like a giant one.',
  body: 'A model is only as good as what it is given and what checks it. The studio gives DeepSeek both, so a small team gets AI engineering for a fraction of what the big platforms charge.',
  others: 'DeepSeek is the default. Prefer another model? The studio runs on Claude and OpenAI too.',
  wallpaper: Wallpaper.Moss,
}

/** What the studio gives the model, and what checks it, before anything it writes is kept. */
export const MODEL_INPUTS: Point[] = [
  {
    title: 'A map of your codebase',
    body: 'Its parts, how they connect and where each thing lives, read before the first line is written.',
  },
  { title: 'A clear ticket', body: 'What to build and how to know it is done, written when the sprint is planned.' },
  { title: 'Your docs', body: "The project's own docs and the ones in its repository, at hand in every chat." },
  { title: 'Tests before done', body: 'It runs the tests on its own machine, and a person marks each test case.' },
  { title: 'A review before merge', body: 'Every change is read line by line, and a person merges it.' },
  {
    title: 'Open source to self-host',
    body: 'Run it on your own server at no cost, and pay DeepSeek directly for what you use.',
  },
]
