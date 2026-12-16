import { BriefcaseBusiness } from 'lucide-react'
import type { MemberDiscipline } from '@blacksmith/api'
import type { SwitcherItem } from '@blacksmith/ui-kit'
import { ARCHETYPE_OPTIONS } from '../archetype-picker'
import { FOCUS_BLURB, FOCUS_ICON, FOCUS_LABEL, PROJECT_FOCUSES, firstSentence, type ProjectFocus } from '../utils'

export interface IdentityOption extends SwitcherItem {
  /** The longer line, for wherever there is room after choosing.
   *  `description` is the one-liner inside the list. */
  detail?: string
}

/** The kinds of senior to train toward, as options for a picker. */
export function archetypeOptions(): IdentityOption[] {
  return ARCHETYPE_OPTIONS.map((option) => ({
    id: option.value,
    label: option.title,
    avatar: option.icon,
    description: firstSentence(option.description),
    detail: option.description,
  }))
}

/** One part of a codebase someone works on, as an option for a picker. */
function focusOption(value: ProjectFocus): IdentityOption {
  const Icon = FOCUS_ICON[value]
  return {
    id: value,
    label: FOCUS_LABEL[value],
    avatar: <Icon size={14} aria-hidden />,
    description: FOCUS_BLURB[value],
    detail: FOCUS_BLURB[value],
  }
}

/** The parts of a codebase someone works on, as options for a picker. */
export function focusOptions(): IdentityOption[] {
  return PROJECT_FOCUSES.map(focusOption)
}

/** What somebody may do on a project, as options for a picker, in the order the server lists them: an engineering discipline
 *  with its focus's icon, any other with a plain one; a discipline's own description, else its focus's blurb. A workspace's
 *  own disciplines need nothing here. */
export function disciplineOptions(disciplines: readonly MemberDiscipline[]): IdentityOption[] {
  return disciplines.map((discipline) => {
    const focus = PROJECT_FOCUSES.find((value) => value === discipline.focus)
    const own = discipline.description ? { description: discipline.description, detail: discipline.description } : {}
    if (!focus)
      return {
        id: discipline.key,
        label: discipline.label,
        avatar: <BriefcaseBusiness size={14} aria-hidden />,
        ...own,
      }
    return { ...focusOption(focus), id: discipline.key, label: discipline.label, ...own }
  })
}
