import { CalendarRange, Columns3, type LucideIcon } from 'lucide-react'
import { DeliveryModeEnum } from '@blacksmith/api'

interface DeliveryMode {
  mode: DeliveryModeEnum
  title: string
  icon: LucideIcon
  description: string
  /** What working this way means, for the guide that explains both. */
  points: string[]
  /** How the project runs, for a member who reads the settings. */
  now: string
  /** The way to the other mode, from this one: its button and its preview's title. */
  action: string
  switchTitle: string
  /** Said once a project has moved to this mode. */
  done: string
}

/** The two ways a project can run, with everything the Work settings say about each. */
export const DELIVERY_MODES: Record<DeliveryModeEnum, DeliveryMode> = {
  sprint: {
    mode: DeliveryModeEnum.SPRINT,
    title: 'Sprints',
    icon: CalendarRange,
    description: 'Tickets are planned into sprints of a fixed length, with a kickoff and a retro.',
    points: [
      'Work is planned up front into a sprint of a set length, such as one or two weeks.',
      'A kickoff call opens each sprint and a retro closes it.',
      'Tickets go from To do to In progress, In review, QA, Design review and Done.',
      'An agent works a ticket when somebody hands it over, while the AI agent switch is on.',
      'QA and design review are each switched on or off for the whole project.',
    ],
    now: 'In sprints: tickets are planned into sprints of a fixed length.',
    action: 'Switch to Flow',
    switchTitle: 'Switch this project to Flow?',
    done: 'The project runs in sprints again',
  },
  flow: {
    mode: DeliveryModeEnum.FLOW,
    title: 'Flow (AISDLC)',
    icon: Columns3,
    description: 'Tickets move through stages one at a time, and each stage holds a set number at once.',
    points: [
      'There are no sprints: a ticket moves from Backlog to Plan, Specs, Build, Review, Test, Deploy and Maintain as soon as the next stage has room.',
      'Each stage holds a set number of tickets. A full stage takes no more until one moves on, so work gets finished before more starts.',
      'An agent writes every ticket in Build.',
      'In Review the code review and CI run. Changes asked for send it back to Build.',
      'In Test the ticket is checked against its test cases.',
      'In Deploy the owner accepts the work before it merges.',
      'Goals take the place of sprints, and the project can go back to sprints at any time.',
    ],
    now: 'On Flow: tickets move through stages, and each stage holds a set number at once.',
    action: 'Switch to sprints',
    switchTitle: 'Switch this project back to sprints?',
    done: 'The project now runs on Flow',
  },
}
