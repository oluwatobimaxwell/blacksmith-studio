import { Plus } from 'lucide-react'
import { Flex, RecordRow, Text, useDisclosure } from '@blacksmith/ui-kit'
import type { ChatTarget } from '@/api/hooks/chat'
import { AddQaCaseDialog } from './add-qa-case-dialog'

/** At the foot of the checklist: adding a test case of one's own, in a dialog. */
export function AddQaCaseRow({ target }: { target: ChatTarget }) {
  const dialog = useDisclosure()
  return (
    <>
      <RecordRow onClick={dialog.onOpen} hideChevron>
        <Flex align="center" gap="sm" color="ink.muted">
          <Plus size={14} aria-hidden />
          <Text fontSize="13px">Add a test case</Text>
        </Flex>
      </RecordRow>
      <AddQaCaseDialog target={target} isOpen={dialog.isOpen} onClose={dialog.onClose} />
    </>
  )
}
