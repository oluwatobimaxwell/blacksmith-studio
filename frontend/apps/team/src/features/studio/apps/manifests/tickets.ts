import { BuiltInAppEnum } from '@blacksmith/api'
import type { AppManifest } from '../types'

export const TICKETS_APP: AppManifest = {
  id: BuiltInAppEnum.STUDIO_TICKETS,
  group: {
    label: 'Tickets',
    hint: "What this chat works on, and the project's sprints to manage",
    section: 'Work',
    icon: 'list-todo',
  },
  shows: { in: ['chat', 'session'] },
  adds: {
    tab: { builtIn: { page: 'tickets', repeats: { own: ['tickets', 'work', 'ticket'], identity: 'ticket' } } },
  },
  shortcut: 'mod+i',
}
