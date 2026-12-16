import { Flex, Skeleton } from '@ui-kit/atoms'
import { AuthFrame } from '../auth-layout/auth-frame'

/**
 * A sign-in page before it has loaded, in the sign-in page's own frame:
 * the brand and the panel's ground, and placeholders in the form's own
 * order: the heading, the two quick sign-ins, the line down to email,
 * the two fields, the button and the link to the other page. The app's
 * frame here would flash a sidebar that the page never has.
 */
export function AuthSkeleton() {
  return (
    <AuthFrame picture={null}>
      <Flex direction="column" gap="lg" role="status" aria-busy="true" aria-label="Loading">
        <Flex direction="column" gap="sm">
          <Skeleton h="30px" w="55%" />
          <Skeleton h="14px" w="70%" />
        </Flex>
        <Flex direction="column" gap="md">
          <Skeleton h="48px" borderRadius="pill" />
          <Skeleton h="48px" borderRadius="pill" />
          <Skeleton h="1px" />
        </Flex>
        <Flex direction="column" gap="md">
          <Skeleton h="48px" borderRadius="md" />
          <Skeleton h="48px" borderRadius="md" />
          <Skeleton h="48px" borderRadius="pill" />
        </Flex>
        <Skeleton h="14px" w="45%" />
      </Flex>
    </AuthFrame>
  )
}
