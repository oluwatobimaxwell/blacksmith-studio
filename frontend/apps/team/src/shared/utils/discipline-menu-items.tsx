import { Check } from 'lucide-react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'

/** One row per work discipline, in the server's order, the one held ticked. */
export function disciplineMenuItems(
  disciplines: readonly { key: string; label: string }[],
  value: string,
  onSelect: (key: string) => void,
  isDisabled?: boolean,
): ActionMenuItem[] {
  return disciplines.map((discipline) => ({
    label: discipline.label,
    command: discipline.key === value ? <Check size={14} aria-hidden /> : undefined,
    onClick: () => onSelect(discipline.key),
    isDisabled: discipline.key === value || isDisabled,
  }))
}
