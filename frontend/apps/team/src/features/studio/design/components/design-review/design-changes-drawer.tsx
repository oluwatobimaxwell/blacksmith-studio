import pluralize from 'pluralize'
import { Button, CheckboxField, DrawerPanel, Flex, Text, TextareaField } from '@blacksmith/ui-kit'
import { UploadPicker } from '@blacksmith/common'
import type { DesignReviewDecision } from '../../hooks/use-design-review-decision'

interface Props {
  changes: DesignReviewDecision['changes']
  isSaving: boolean
}

/** Sending the design back for changes, from the right: the open notes going with it, anything to add, screenshots,
 *  and whether the teammate hears now. */
export function DesignChangesDrawer({ changes, isSaving }: Props) {
  return (
    <DrawerPanel
      isOpen={changes.isOpen}
      onClose={changes.close}
      placement="right"
      size="md"
      title="Send the design back for changes"
      footer={
        <Flex align="center" justify="flex-end" gap="sm" w="full">
          {changes.waitingOn && (
            <Text fontSize="12px" color="ink.faint" mr="auto">
              {changes.waitingOn}
            </Text>
          )}
          <Button variant="subtle" onClick={changes.close}>
            Cancel
          </Button>
          <Button variant="primary" onClick={changes.send} isDisabled={!changes.canSend} isLoading={isSaving}>
            Send back
          </Button>
        </Flex>
      }
    >
      <Flex direction="column" gap="lg">
        <CheckboxField
          label="Send it to the agent in the chat"
          isChecked={changes.tellTeammate}
          onChange={(event) => changes.setTellTeammate(event.target.checked)}
        />
        {changes.tellTeammate && changes.openNoteCount > 0 && (
          <CheckboxField
            label={`With the ${pluralize('open design note', changes.openNoteCount, true)}`}
            isChecked={changes.passNotes}
            onChange={(event) => changes.setPassNotes(event.target.checked)}
          />
        )}
        <TextareaField
          label={changes.copy.label}
          helper={changes.copy.helper}
          placeholder={changes.copy.placeholder}
          value={changes.note}
          onChange={(event) => changes.setNote(event.target.value)}
          rows={changes.copy.fallback ? 3 : 6}
          autoFocus
        />
        <Flex direction="column" gap="xs">
          <Text fontSize="13px" fontWeight={500} color="ink">
            Screenshots
          </Text>
          <UploadPicker
            upload={changes.images}
            accept="image/*,video/*"
            hint="Images or recordings, up to 25 MB each."
          />
        </Flex>
      </Flex>
    </DrawerPanel>
  )
}
