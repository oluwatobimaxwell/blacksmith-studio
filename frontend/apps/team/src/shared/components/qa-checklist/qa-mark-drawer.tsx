import { Flex } from '@chakra-ui/react'
import { Button, Divider, DrawerPanel, Text, TextareaField } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'
import { UploadPicker } from '@blacksmith/common'
import type { QaMarkDrawerState } from './hooks/use-qa-mark-drawer'
import { QaCaseSummary } from './qa-case-summary'

interface Props {
  drawer: QaMarkDrawerState
  qaCase: QaCase
}

/** From the right: the case in full, then what went wrong and evidence of it, or proof of a pass. */
export function QaMarkDrawer({ drawer, qaCase }: Props) {
  const verb = drawer.isProof ? 'Add proof' : 'Mark failed'
  return (
    <DrawerPanel
      isOpen={drawer.isOpen}
      onClose={drawer.close}
      placement="right"
      size="md"
      title={verb}
      footer={
        <Flex align="center" justify="flex-end" gap="sm" w="full">
          {drawer.waitingOn && (
            <Text fontSize="12px" color="ink.faint" mr="auto">
              {drawer.waitingOn}
            </Text>
          )}
          <Button variant="subtle" onClick={drawer.close}>
            Cancel
          </Button>
          <Button
            variant={drawer.isProof ? 'primary' : 'danger'}
            onClick={drawer.mark}
            isDisabled={!drawer.canMark}
            isLoading={drawer.isMarking}
          >
            {verb}
          </Button>
        </Flex>
      }
    >
      {/* Clicks and keys stop here: the row this opens from opens on them. */}
      <Flex
        direction="column"
        gap="lg"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <QaCaseSummary qaCase={qaCase} />
        <Divider />
        {!drawer.isProof && (
          <TextareaField
            label="What went wrong"
            helper="This is what the agent works from when the work goes back."
            placeholder="What you did, what you expected, and what happened instead"
            value={drawer.note}
            onChange={(event) => drawer.setNote(event.target.value)}
            rows={5}
            autoFocus
          />
        )}
        <Flex direction="column" gap="xs">
          <Text fontSize="13px" fontWeight={500} color="ink">
            {drawer.isProof ? 'Proof it works' : 'Evidence'}
          </Text>
          <UploadPicker
            upload={drawer.evidence}
            accept="image/*,video/*,application/pdf,text/plain"
            hint="Screenshots, recordings, PDFs or logs, up to 25 MB each."
          />
        </Flex>
      </Flex>
    </DrawerPanel>
  )
}
