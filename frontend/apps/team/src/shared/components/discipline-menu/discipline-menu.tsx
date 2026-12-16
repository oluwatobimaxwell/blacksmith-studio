import { ChevronDown } from 'lucide-react'
import { ActionMenu, Button } from '@blacksmith/ui-kit'
import { disciplineMenuItems } from '@/shared/utils/discipline-menu-items'

interface Props {
  /** The discipline held, by name, or what to say when there is none. */
  label: string
  disciplines: readonly { key: string; label: string }[]
  /** The key of the discipline held. */
  value: string
  onPick: (key: string) => void
  isChanging?: boolean
  /** Who it is the discipline of, said in full to a screen reader. */
  ariaLabel: string
}

/** Someone's work discipline as a quiet button that opens the disciplines to give them instead, the one held ticked. */
export function DisciplineMenu({ label, disciplines, value, onPick, isChanging, ariaLabel }: Props) {
  return (
    <ActionMenu
      trigger={
        <Button
          variant="subtle"
          size="xs"
          alignSelf="flex-start"
          rightIcon={<ChevronDown size={12} aria-hidden />}
          aria-label={ariaLabel}
        >
          {label}
        </Button>
      }
      items={disciplineMenuItems(disciplines, value, onPick, isChanging)}
    />
  )
}
