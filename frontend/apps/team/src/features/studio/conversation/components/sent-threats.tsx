import pluralize from 'pluralize'
import { ShieldAlert } from 'lucide-react'
import { Divider, Flex, Surface, Text } from '@blacksmith/ui-kit'
import { useOpenThreat } from '../../composer/hooks/use-open-threat'
import { SentThreatRow } from './sent-threat-row'
import type { ThreatRef } from '@/features/security/utils'

interface Props {
  threats: readonly ThreatRef[]
  /** Fainter while the message is on its way. */
  isSending?: boolean
}

/** The threats a message handed to the security teammate, as a card above its words, worst first as they were sent;
 *  each opens in the Security center's drawer. */
export function SentThreats({ threats, isSending = false }: Props) {
  const openThreat = useOpenThreat()
  return (
    <Surface
      p={0}
      w="full"
      maxW="560px"
      borderRadius="lg"
      overflow="hidden"
      opacity={isSending ? 0.7 : 1}
      transition="opacity 0.2s ease"
    >
      <Flex
        align="center"
        gap="xs"
        px="md"
        py="xs"
        bg="surface.subtle"
        borderBottom="1px solid"
        borderColor="border.subtle"
        color="ink.muted"
      >
        <ShieldAlert size={13} aria-hidden />
        <Text as="span" fontSize="12px" fontWeight={600} color="inherit">
          {pluralize('threat', threats.length, true)} to fix
        </Text>
      </Flex>
      {threats.map((threat, index) => (
        <Flex key={threat.key} direction="column">
          {index > 0 && <Divider borderColor="border.subtle" />}
          <SentThreatRow threat={threat} onOpen={() => openThreat(threat.key)} />
        </Flex>
      ))}
    </Surface>
  )
}
