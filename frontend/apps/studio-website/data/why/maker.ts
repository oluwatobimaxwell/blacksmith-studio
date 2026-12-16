import { Github, Linkedin } from 'lucide-react'
import type { NavLink } from '@/lib/nav'

const GITHUB_URL = 'https://github.com/oluwatobimaxwell'

/** The person who makes Blacksmith Studio, named on the Why page and at the foot of every page. */
export const MAKER = {
  name: 'Tobi Sholanke',
  /** A square crop of their face, for the round picture beside their note. */
  photo: '/maker/tobi-sholanke.jpg',
  role: 'Senior Software Engineer',
  /** One line on what they are doing, under their name at the end of a post. */
  bio: 'Building Blacksmith Studio, so a whole team and its AI agents work from one shared context.',
  /** Where their name links to, at the foot of every page. */
  profileUrl: GITHUB_URL,
  /** Where to find them. */
  links: [
    { label: 'GitHub', href: GITHUB_URL, icon: Github },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/tobisholanke/', icon: Linkedin },
  ] satisfies NavLink[],
}

/** Why the studio exists, in the maker's own words: one paragraph each. */
export const MAKER_NOTE = [
  'If your team uses AI to write code, you know the feeling. Everyone has their own chat, and each chat knows only what one person pasted into it. Each person gets faster, but the team does not. And the big AI platforms are priced out of reach for most small teams.',
  'I built Blacksmith Studio around one shared context for the whole team: the codebase, the sprint, the tickets and the docs, the same for every person and every AI agent. Every change comes back as a pull request a person reviews. It runs on DeepSeek by default, and with that context and those checks, it works like a giant model at a fraction of the cost. Claude and OpenAI work too.',
  'Self-hosted, it will be open source and free. Blacksmith Experience runs the cloud, so there is a business behind it, not only me.',
]
