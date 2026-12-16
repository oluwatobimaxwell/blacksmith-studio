import { useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Alert, BrandLockup, Button, Card, Flex, Heading, Text, useToast } from '@blacksmith/ui-kit'
import { AuthPath, useAuth, useRedirectAfterAuth } from '@blacksmith/auth'
import { ShieldCheck } from 'lucide-react'
import type { OrganizationManager } from '@blacksmith/api'
import { useAcceptManagerInvite } from '@/api/hooks/managers'
import { buildPath, Path } from '@/router/paths'

/**
 * Manager invite landing — reached from an email link with a single-use
 * token. There's no preview endpoint (the org name + role stay private
 * until claim), so the flow is intentionally lean: a short note plus the
 * accept affordance. Authed users tap Accept → claim → land in the org's
 * workspace. Anonymous users get sign-in / sign-up CTAs that preserve
 * the return path so they land back here after auth.
 */
export default function ManagerInvitePage() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { buildAuthTo } = useRedirectAfterAuth()
  const accept = useAcceptManagerInvite()
  const toast = useToast()
  const [acceptError, setAcceptError] = useState<string | null>(null)

  const handleAccept = () => {
    if (!token) return
    setAcceptError(null)
    accept.mutate(
      { body: { token } },
      {
        onSuccess: (manager) => {
          toast({
            intent: 'success',
            title: 'You’re now a manager',
            description: 'Opening the organisation.',
          })
          const orgId = (manager as OrganizationManager | undefined)?.organization
          navigate(orgId ? buildPath(Path.Overview, orgId) : '/')
        },
        onError: (err) => {
          setAcceptError(err instanceof Error ? err.message : 'Try again.')
        },
      },
    )
  }

  if (!token) {
    return (
      <FullScreen>
        <InviteShell>
          <Alert intent="danger" title="This invite link doesn't work">
            The link is missing a token. Ask the admin to send a fresh one.
          </Alert>
        </InviteShell>
      </FullScreen>
    )
  }

  return (
    <FullScreen>
      <InviteShell>
        <Flex direction="column" gap="lg" align="stretch" w="full">
          <Flex direction="column" gap="xs">
            <Text variant="eyebrow" color="ink.muted">
              Manager invitation
            </Text>
            <Heading size="xl" lineHeight="1.15">
              You’re invited to manage an organisation
            </Heading>
            <Text variant="muted">
              Accept to join as a manager. You'll run projects, look after the people on them, and read your team's
              standups.
            </Text>
          </Flex>

          {acceptError && (
            <Alert intent="danger" title="Couldn't accept the invite">
              {acceptError}
            </Alert>
          )}

          {user ? (
            <Flex direction="column" gap="sm" w="full">
              <Button variant="primary" onClick={handleAccept} isLoading={accept.isPending} w="full">
                Accept invite
              </Button>
              <Text variant="muted" fontSize="xs">
                Signed in as {user.email}.
              </Text>
            </Flex>
          ) : (
            <Flex direction="column" gap="sm" w="full">
              <Text fontSize="sm">Sign in or create an account to accept — you'll come back here to finish.</Text>
              <Flex gap="sm">
                <Button variant="primary" onClick={() => navigate(buildAuthTo(AuthPath.Login))}>
                  Sign in
                </Button>
                <Button variant="subtle" onClick={() => navigate(buildAuthTo(AuthPath.Register))}>
                  Create account
                </Button>
              </Flex>
            </Flex>
          )}

          <Text variant="muted" fontSize="xs">
            Not expecting this?{' '}
            <Box
              as="button"
              onClick={() => navigate('/')}
              textDecoration="underline"
              color="ink.muted"
              _hover={{ color: 'ink' }}
            >
              Skip and go to your workspace.
            </Box>
          </Text>
        </Flex>
      </InviteShell>
    </FullScreen>
  )
}

function InviteShell({ children }: { children: ReactNode }) {
  return (
    <Card maxW="480px" w="full" p="xl">
      <Flex direction="column" gap="lg" align="flex-start" w="full">
        <Flex justify="space-between" align="center" w="full" gap="md">
          <BrandLockup size="md" />
          <Flex
            align="center"
            justify="center"
            w="36px"
            h="36px"
            borderRadius="full"
            bg="surface.canvas"
            color="ink.muted"
            flexShrink={0}
          >
            <ShieldCheck size={18} strokeWidth={1.6} />
          </Flex>
        </Flex>
        {children}
      </Flex>
    </Card>
  )
}

function FullScreen({ children }: { children: ReactNode }) {
  return (
    <Box
      w="100vw"
      minH="screen"
      bg="surface.canvas"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px="lg"
      py="xl"
    >
      {children}
    </Box>
  )
}
