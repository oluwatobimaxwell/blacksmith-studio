import { Flex, Skeleton } from '@ui-kit/atoms'
import { CentredAuthFrame } from '../auth-layout/centred-auth-frame'

/**
 * A sign-in page before it has loaded, in the sign-in page's own frame: placeholders in the form's own order, the
 * heading, the two quick sign-ins, the line down to email, the field and its button, and the link to the other page.
 * The app's frame here would flash a sidebar that the page never has.
 */
export function AuthSkeleton() {
  return (
    <CentredAuthFrame>
      <Flex direction="column" align="center" gap="lg" role="status" aria-busy="true" aria-label="Loading">
        <Skeleton h="28px" w="60%" />
        <Flex direction="column" gap="sm" w="full">
          <Skeleton h="40px" borderRadius="sm" />
          <Skeleton h="40px" borderRadius="sm" />
        </Flex>
        <Skeleton h="1px" w="full" />
        <Flex direction="column" gap="sm" w="full">
          <Skeleton h="40px" borderRadius="md" />
          <Skeleton h="40px" borderRadius="sm" />
        </Flex>
        <Skeleton h="14px" w="45%" />
      </Flex>
    </CentredAuthFrame>
  )
}
