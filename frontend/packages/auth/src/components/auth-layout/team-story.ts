import { Bot, CalendarRange, Code2, Inbox, ListChecks, Rocket } from 'lucide-react'
import type { PanelStory } from './panel-story'

/** For teams at work: a request becomes shipped code, with the agent working beside the developers. The two
 *  sides light together, since neither works alone. */
export const TEAM_STORY: PanelStory = {
  eyebrow: 'Your team, working',
  headline: 'An agent that works with your developers.',
  body: 'Say what your product needs and the agent writes the tickets with you. It builds them beside your developers, on your own GitHub, and reviews the pull requests.',
  graph: {
    stops: [
      { id: 'request', title: 'A request', line: 'Something your product needs', icon: Inbox, x: 0, y: 140 },
      {
        id: 'tickets',
        title: 'Tickets',
        line: 'The agent helps you write clear ones',
        icon: ListChecks,
        x: 260,
        y: 140,
      },
      {
        id: 'sprint',
        title: 'Sprint planned',
        line: 'Your team decides what comes first',
        icon: CalendarRange,
        x: 520,
        y: 140,
      },
      { id: 'devs', title: 'Your developers', line: 'Write the code, on your own GitHub', icon: Code2, x: 780, y: 0 },
      { id: 'ai', title: 'The agent', line: 'Builds tickets and reviews pull requests', icon: Bot, x: 780, y: 280 },
      {
        id: 'shipped',
        title: 'Shipped together',
        line: 'Daily summaries show where everything stands',
        icon: Rocket,
        x: 1040,
        y: 140,
      },
    ],
    links: [
      { id: 'request-tickets', source: 'request', target: 'tickets' },
      { id: 'tickets-sprint', source: 'tickets', target: 'sprint' },
      { id: 'sprint-devs', source: 'sprint', target: 'devs' },
      { id: 'sprint-ai', source: 'sprint', target: 'ai' },
      { id: 'devs-shipped', source: 'devs', target: 'shipped' },
      { id: 'ai-shipped', source: 'ai', target: 'shipped' },
    ],
    walks: [{ stops: ['request', 'tickets', 'sprint', ['devs', 'ai'], 'shipped'] }],
  },
}
