import { useDisclosure, Link, Text } from '@blacksmith/ui-kit'
import { GITHUB_SIGNUP_URL } from '../github/utils/github-signup-url'

/** For someone with no GitHub account: where to make one, and what to do once they have. */
export function GithubSignupHint() {
  const { isOpen: hasLeft, onOpen: onLeave } = useDisclosure()

  if (hasLeft) {
    return (
      <Text fontSize="13px" color="ink">
        Once your GitHub account is ready, come back here and click Connect GitHub. Your choices are saved.
      </Text>
    )
  }
  return (
    <Text fontSize="13px" color="ink.muted">
      No GitHub account yet?{' '}
      <Link href={GITHUB_SIGNUP_URL} isExternal onClick={onLeave} fontWeight={600}>
        Create one free
      </Link>
    </Text>
  )
}
