import { Lock } from 'lucide-react'
import { EmptyState, Flex } from '@blacksmith/ui-kit'

interface NotAllowedPageProps {
  /** Backend-provided reason — surfaced verbatim to the caller so
   *  they know why the section is off-limits (e.g. "Only owners and
   *  admins can edit organisation settings."). */
  reason: string
}

/**
 * Rendered when the caller navigates directly to an org section
 * their capabilities don't cover. Same EmptyState treatment as the
 * placeholder sections, but with a Lock icon and the actual denial
 * reason from the capability payload.
 */
export function NotAllowedPage({ reason }: NotAllowedPageProps) {
  return (
    <Flex flex={1} align="center" justify="center" minH="50vh">
      <EmptyState
        icon={<Lock size={28} strokeWidth={1.5} />}
        title="You can't view this section"
        description={reason}
      />
    </Flex>
  )
}
