import { Flex } from '@chakra-ui/react'
import type { EnrollmentInvitePreview } from '@blacksmith/api'
import { Button, Text } from '@blacksmith/ui-kit'
import { Entrance, EntranceHeadline, EntranceSetting, EntranceTopics } from '../../entrance'
import type { InviteVersion } from '../types'
import { inviteFacts, orgName, type InviteView } from '../utils'
import { OrgLead } from './org-lead'

interface InviteOpenProps {
  invite: EnrollmentInvitePreview
  version: InviteVersion
  view: Extract<InviteView, 'accept' | 'sign_in' | 'wrong_account'>
  userEmail: string | null
  error: string | null
  isAccepting: boolean
  /** The one button, for whoever is looking. */
  primary: { label: string; onClick: () => void }
  onSignIn: () => void
  onLeave: () => void
}

/** An invite that can be taken up: what it is, what happens next, the
 *  facts to check, and one button for whoever is looking. */
export function InviteOpen(props: InviteOpenProps) {
  const { invite, version, view } = props

  return (
    <Entrance
      headline={
        <EntranceHeadline
          lead={<OrgLead name={orgName(invite)} label={version.workspaceLabel} />}
          eyebrow={version.eyebrow(invite)}
          title={version.title(invite)}
          lede={version.lede(invite)}
        />
      }
      middle={
        <Flex direction="column" gap="lg" w="full" pt="md">
          <EntranceTopics title="What happens next" topics={version.steps(invite)} />
          <Text fontSize="13px" color="ink.faint" lineHeight="1.6">
            {version.privacy(invite)}
          </Text>
        </Flex>
      }
      settings={inviteFacts(version, invite).map(([label, value]) => (
        <EntranceSetting key={label} label={label}>
          <Text fontSize="14px" noOfLines={1}>
            {value}
          </Text>
        </EntranceSetting>
      ))}
      note={
        view === 'wrong_account'
          ? `This invite is for ${invite.invited_email}, and you are signed in as ${props.userEmail}.`
          : props.error
      }
      actionLabel={props.primary.label}
      onAction={props.primary.onClick}
      isActionDisabled={props.isAccepting}
      secondaryAction={
        view === 'sign_in' ? (
          <Button variant="subtle" size="sm" onClick={props.onSignIn}>
            I already have an account
          </Button>
        ) : view === 'accept' ? (
          <Button variant="subtle" size="sm" onClick={props.onLeave}>
            Not now
          </Button>
        ) : undefined
      }
    />
  )
}
