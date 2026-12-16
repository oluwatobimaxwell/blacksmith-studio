import type { LucideIcon } from 'lucide-react'
import { Plus } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { useQaMarkDrawer } from './hooks/use-qa-mark-drawer'
import type { QaCaseActions } from './hooks/use-qa-case-actions'
import { QaMarkDrawer } from './qa-mark-drawer'

interface Props {
  actions: QaCaseActions
  qaCase: QaCase
  label: string
  icon?: LucideIcon
}

/** Opens the drawer that adds screenshots or recordings to a passed case. Optional proof. */
export function QaAddProof({ actions, qaCase, label, icon: Icon = Plus }: Props) {
  const proof = useQaMarkDrawer(actions, qaCase, 'passed')
  return (
    <>
      <Button
        variant="soft"
        size="sm"
        alignSelf="center"
        leftIcon={<Icon size={14} aria-hidden />}
        onClick={proof.open}
      >
        {label}
      </Button>
      <QaMarkDrawer drawer={proof} qaCase={qaCase} />
    </>
  )
}
