import { useEffect, useState } from 'react'
import { Box, Stack } from '@chakra-ui/react'
import {
  Button,
  Divider,
  Link,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SwitchField,
  Text,
} from '@blacksmith/ui-kit'
import { useConsent } from './use-consent'
import { REJECT_NON_ESSENTIAL, type ConsentChoice } from './types'

export interface ConsentPreferencesProps {
  isOpen: boolean
  onClose: () => void
  /** Where the cookie policy lives. Absolute on the app, a path on the
   *  marketing site, so the caller supplies it. */
  policyHref: string
}

/**
 * The categories, and a toggle for each one that is genuinely a
 * choice. Opens from the notice and from the footer, so somebody who
 * accepted last month can change their mind without clearing cookies.
 */
export function ConsentPreferences({ isOpen, onClose, policyHref }: ConsentPreferencesProps) {
  const { choice, save, rejectNonEssential } = useConsent()
  const [draft, setDraft] = useState<ConsentChoice>(choice ?? REJECT_NON_ESSENTIAL)

  // Reopening shows what is currently stored, not what was left on
  // screen the last time the dialog was closed without saving.
  useEffect(() => {
    if (isOpen) setDraft(choice ?? REJECT_NON_ESSENTIAL)
  }, [isOpen, choice])

  const handleSave = () => {
    save(draft)
    onClose()
  }

  const handleReject = () => {
    rejectNonEssential()
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg" isCentered>
      <ModalOverlay />
      <ModalContent data-testid="consent-preferences">
        <ModalHeader>Cookie preferences</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Stack spacing="lg">
            <Text variant="muted">
              Choose what we may store on this device. You can change this at any time. Read the{' '}
              <Link href={policyHref} textDecoration="underline">
                cookie policy
              </Link>{' '}
              for the full list.
            </Text>

            <Divider />

            <Stack spacing="xs">
              <SwitchField
                id="consent-necessary"
                label="Strictly necessary"
                helper="Signs you in, keeps the session secure, and remembers this choice. Always on."
                isChecked
                isDisabled
                isReadOnly
              />
            </Stack>

            <Stack spacing="xs">
              <SwitchField
                id="consent-analytics"
                label="Analytics"
                helper="Which pages get used and where people get stuck, so we can fix the parts that do not work."
                isChecked={draft.analytics}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    analytics: event.target.checked,
                  }))
                }
              />
            </Stack>

            <Stack spacing="xs">
              <SwitchField
                id="consent-marketing"
                label="Marketing"
                helper="Lets services we work with, such as social networks, tell us how people find us."
                isChecked={draft.marketing}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    marketing: event.target.checked,
                  }))
                }
              />
            </Stack>
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Box display="flex" flexWrap="wrap" gap="sm" justifyContent="flex-end" width="full">
            <Button variant="secondary" onClick={handleReject}>
              Reject non-essential
            </Button>
            <Button variant="primary" onClick={handleSave}>
              Save preferences
            </Button>
          </Box>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
