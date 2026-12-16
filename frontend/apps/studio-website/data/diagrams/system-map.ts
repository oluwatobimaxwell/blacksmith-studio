import type { DiagramNode } from '@/data/diagrams/diagram-node'

/** One stage of the studio's work, and what happens in it. */
export interface SystemPhase {
  title: string
  items: DiagramNode[]
}

/** The studio from planning to production, in order. */
export const SYSTEM_PHASES: SystemPhase[] = [
  {
    title: 'PLAN',
    items: [
      { title: 'Sprint', detail: 'Written with the agent' },
      { title: 'Tickets', detail: 'Goal, brief and order' },
      { title: 'Board', detail: 'Who is on what' },
    ],
  },
  {
    title: 'BUILD',
    items: [
      { title: 'The agent', detail: 'A chat for the work' },
      { title: 'Own branch', detail: 'And its own machine' },
      { title: 'Quick changes', detail: 'No ticket needed' },
    ],
  },
  {
    title: 'QUALITY',
    items: [
      { title: 'Code review', detail: 'By the reviewer' },
      { title: 'Test cases', detail: 'Written by the agent' },
      { title: 'Preview', detail: "The branch's environment" },
    ],
  },
  {
    title: 'SHIP',
    items: [
      { title: 'Pull request', detail: 'In your GitHub' },
      { title: 'Merge', detail: 'By a person' },
      { title: 'Deploy', detail: 'To your own servers' },
    ],
  },
  {
    title: 'SECURE',
    items: [
      { title: 'Security center', detail: 'Code, packages, secrets' },
      { title: 'Fixes', detail: 'By the agent' },
      { title: 'Overview', detail: 'What needs you today' },
    ],
  },
]

/** What every stage runs on, one under each. */
export const SYSTEM_FOUNDATION: DiagramNode[] = [
  { title: 'Shared context', detail: 'Code, artifacts, logs' },
  { title: 'AI model', detail: 'DeepSeek, Claude, OpenAI' },
  { title: 'Your GitHub', detail: 'Code and pull requests' },
  { title: 'Your servers', detail: 'Linked by a runner' },
  { title: 'Connectors', detail: 'Linear, Sentry, Notion' },
]

export const SYSTEM_LOOP = 'Findings become tickets for the next sprint'
export const SYSTEM_FOUNDATION_LABEL = 'WHAT IT ALL RUNS ON'
