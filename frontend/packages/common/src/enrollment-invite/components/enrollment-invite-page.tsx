import { Flex } from '@chakra-ui/react'
import { AmbientBackground, BrandLockup, Skeleton, Toolbar } from '@blacksmith/ui-kit'
import { OtherAppRedirect } from '../../workspace-app'
import { useEnrollmentInvite, type EnrollmentInviteOptions } from '../hooks/use-enrollment-invite'
import { InviteClosed } from './invite-closed'
import { InviteOpen } from './invite-open'

/** The page an invite email links to: what the invite is for, said for
 *  the kind of workspace that sent it, and one way to take it up. */
export function EnrollmentInvitePage(options: EnrollmentInviteOptions) {
  const page = useEnrollmentInvite(options)
  const { invite, version, view } = page

  if (page.elsewherePath) return <OtherAppRedirect path={page.elsewherePath} />

  return (
    <Flex direction="column" h="screen" minH={0}>
      <AmbientBackground intensity={1.4} />
      <Toolbar start={<BrandLockup size="md" />} />
      {page.isLoading ? (
        <Flex direction="column" gap="md" w="full" maxW="620px" mx="auto" px="lg" py="xl">
          <Skeleton h="40px" w="180px" borderRadius="md" />
          <Skeleton h="40px" w="80%" borderRadius="md" />
          <Skeleton h="60px" borderRadius="md" />
        </Flex>
      ) : page.isMissing || !invite || !version || !view ? (
        <InviteClosed view="missing" onLeave={page.onLeave} />
      ) : view === 'expired' || view === 'revoked' || view === 'accepted' ? (
        <InviteClosed view={view} onLeave={page.onLeave} />
      ) : (
        <InviteOpen
          invite={invite}
          version={version}
          view={view}
          userEmail={page.userEmail}
          error={page.error}
          isAccepting={page.isAccepting}
          primary={page.primary}
          onSignIn={page.onSignIn}
          onLeave={page.onLeave}
        />
      )}
    </Flex>
  )
}
