import { Flex } from '@chakra-ui/react'
import { Button, ProfileModal, Text } from '@blacksmith/ui-kit'
import type { Agent } from '@blacksmith/api'

/** Who is asking, as the dialog shows them. */
export interface ConfirmPerson {
  name: string
  avatarUrl?: string | null
  pronouns?: string
  /** Under the name: their role on the ticket. */
  subtitle: string
}

/** The developer, from their agent where it has loaded. */
export function developerOf(agent: Agent | null, fallbackName: string): ConfirmPerson {
  return {
    name: agent?.name ?? fallbackName,
    avatarUrl: agent?.avatar_url,
    pronouns: agent?.pronouns,
    subtitle: agent?.role ? `${agent.role} · Developer on this ticket` : 'Developer on this ticket',
  }
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  isPending: boolean
  /** The question, on the band. */
  eyebrow: string
  /** The agent asking for the go-ahead, in their own words. */
  message: string
  confirmLabel: string
  person: ConfirmPerson
}

/** An agent asking before it acts: who they are, what they will do, and the go-ahead. */
export function TeammateConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  isPending,
  eyebrow,
  message,
  confirmLabel,
  person,
}: Props) {
  return (
    <ProfileModal
      isOpen={isOpen}
      onClose={isPending ? () => undefined : onClose}
      eyebrow={eyebrow}
      person={{ name: person.name, avatarUrl: person.avatarUrl }}
      nameAside={
        person.pronouns && (
          <Text fontSize="12px" color="ink.faint">
            {person.pronouns}
          </Text>
        )
      }
      subtitle={person.subtitle}
      message={message}
      footer={
        <Flex gap="sm" ml="auto">
          <Button variant="subtle" onClick={onClose} isDisabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onConfirm} isLoading={isPending}>
            {confirmLabel}
          </Button>
        </Flex>
      }
    />
  )
}
