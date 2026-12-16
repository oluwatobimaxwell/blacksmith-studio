import type { ShortcutGroup } from '@/shared/components/shortcuts-modal'

/** The task page's keyboard shortcuts, as its cheat sheet shows them. */
export const TASK_SHORTCUTS: ShortcutGroup[] = [
  {
    title: 'Navigation',
    rows: [
      { keys: ['J'], description: 'Previous task in sprint' },
      { keys: ['K'], description: 'Next task in sprint' },
      { keys: ['A'], description: 'Jump to Activity' },
      { keys: ['C'], description: 'Jump to Comments' },
    ],
  },
  {
    title: 'Editing',
    rows: [
      { keys: ['E'], description: 'Edit title' },
      { keys: ['D'], description: 'Edit description' },
      { keys: ['⌘', '↵'], description: 'Save comment / edit' },
      { keys: ['Esc'], description: 'Cancel edit' },
    ],
  },
  { title: 'Help', rows: [{ keys: ['?'], description: 'Open this cheat sheet' }] },
]
