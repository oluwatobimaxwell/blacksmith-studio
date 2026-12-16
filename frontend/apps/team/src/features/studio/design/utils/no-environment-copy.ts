import { CircleAlert, MonitorSmartphone, Rocket, type LucideIcon } from 'lucide-react'

interface Args {
  isTicket: boolean
  isFailed: boolean
  canManage: boolean
}

/** What the Previews page says while there is nothing to show: the branch's deploy failed, a ticket's branch is not
 *  deployed, or other work has no test environment. */
export function noEnvironmentCopy({ isTicket, isFailed, canManage }: Args): {
  icon: LucideIcon
  title: string
  description: string
} {
  if (isFailed) {
    return {
      icon: CircleAlert,
      title: "This branch's last deploy failed",
      description: "Nothing of it is live yet. The agent can read the deploy's log, fix the cause and deploy it again.",
    }
  }
  if (isTicket) {
    return {
      icon: Rocket,
      title: 'Deploy this branch to review its design',
      description:
        "The design is reviewed on this ticket's own feature environment, where its change is live. The agent can deploy it and fix what stops it, or deploy it yourself from Go live.",
    }
  }
  return {
    icon: MonitorSmartphone,
    title: 'Where should the change be seen?',
    description: canManage
      ? "The agent can deploy this chat's branch to a feature environment of its own. Or set the test environment, such as your staging site or a dev server, and the studio opens it here."
      : "The agent can deploy this chat's branch to a feature environment of its own. Or ask whoever manages the project to set a test environment in its work settings.",
  }
}
