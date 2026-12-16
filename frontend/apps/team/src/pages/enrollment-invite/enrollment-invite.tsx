import { EnrollmentInvitePage } from '@blacksmith/common/enrollment-invite'
import { useInviteDestination } from './hooks/use-invite-destination'

/** The page an invite email links to. */
export default function EnrollmentInvite() {
  const resolveDestination = useInviteDestination()
  return <EnrollmentInvitePage resolveDestination={resolveDestination} />
}
