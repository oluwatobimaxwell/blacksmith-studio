import { ChevronDown, PenLine, Plus, Sparkles } from 'lucide-react'
import { ActionMenu, Button } from '@blacksmith/ui-kit'
import { MenuOptionLabel } from '@/shared/components/menu-option-label'

interface Props {
  /** The QA engineer who writes them, by first name. */
  qaName: string
  /** Opens the composer's quick actions on the skill that writes test cases. */
  onAsk: () => void
  /** Opens a blank case to write. */
  onWrite: () => void
  variant?: 'primary' | 'secondary'
}

/** Adding test cases, either way: the QA engineer writes them from the change, or the reader writes one. */
export function AddTestCasesMenu({ qaName, onAsk, onWrite, variant = 'secondary' }: Props) {
  return (
    <ActionMenu
      placement="bottom-end"
      listProps={{ minW: '280px', maxW: '320px' }}
      trigger={
        <Button
          variant={variant}
          leftIcon={<Plus size={14} aria-hidden />}
          rightIcon={<ChevronDown size={13} aria-hidden />}
        >
          Add test cases
        </Button>
      }
      items={[
        {
          icon: <Sparkles size={15} aria-hidden />,
          label: (
            <MenuOptionLabel
              title={`Ask ${qaName} to write them`}
              hint="Written from the change, in the chat, with the skill that writes test cases."
            />
          ),
          onClick: onAsk,
        },
        {
          icon: <PenLine size={15} aria-hidden />,
          label: (
            <MenuOptionLabel title="Write one yourself" hint="What it checks, its steps, and what should happen." />
          ),
          onClick: onWrite,
        },
      ]}
    />
  )
}
