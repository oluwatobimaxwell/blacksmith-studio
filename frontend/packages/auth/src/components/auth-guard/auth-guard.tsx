import { Navigate } from 'react-router-dom'
import { Alert, Button, Container, Flex } from '@ui-kit/atoms'
import { useAuth } from '../../hooks/use-auth'
import { AuthPath } from '../../paths'
import { useRedirectAfterAuth } from '../../redirect'
import { AuthLoadingScreen } from '../auth-loading-screen'

interface AuthGuardProps {
  roles?: string[]
  children: React.ReactNode
}

export function AuthGuard({ roles, children }: AuthGuardProps) {
  const { user, isLoading, isAuthenticated } = useAuth()
  const { buildAuthTo } = useRedirectAfterAuth()

  if (isLoading) {
    return <AuthLoadingScreen />
  }

  if (!isAuthenticated) {
    return <Navigate to={buildAuthTo(AuthPath.Login)} replace />
  }

  if (roles && roles.length > 0 && user) {
    const userRoles = (user as { roles?: string[] }).roles ?? []
    const hasRole = roles.some((role) => userRoles.includes(role))
    if (!hasRole) {
      return (
        <Container maxW="md" py="xxxl">
          <Alert intent="danger" title="Access Denied">
            You don't have permission to view this page.
          </Alert>
          <Flex mt="md" justify="center">
            <Button variant="subtle" onClick={() => window.history.back()}>
              Go Back
            </Button>
          </Flex>
        </Container>
      )
    }
  }

  return <>{children}</>
}
