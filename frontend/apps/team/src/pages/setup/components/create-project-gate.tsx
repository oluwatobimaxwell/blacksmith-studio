import { type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { EmptyState, Flex, Page, Spinner } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentOrg } from '@blacksmith/common/hooks'
import { useCreateProject } from '@/shared/hooks/use-create-project'

interface CreateProjectGateProps {
  children: ReactNode
}

/**
 * Route guard for the create-project wizard, on the same
 * `can_add_projects` capability the server checks, so someone landing
 * here by a link sees a clear denial instead of walking the wizard and
 * being refused at the end.
 */
export function CreateProjectGate({ children }: CreateProjectGateProps) {
  const create = useCreateProject()

  if (create.isLoading) {
    return (
      <Flex flex={1} align="center" justify="center" minH="50vh">
        <Spinner />
      </Flex>
    )
  }

  if (!create.canCreate) {
    return <NotAllowedPage />
  }

  return <>{children}</>
}

/**
 * Denial surface — same `<Page>` shell the rest of the setup flow
 * lives in, with breadcrumbs pointing back to the workspace's
 * projects dashboard so the caller has a clear escape hatch.
 */
function NotAllowedPage() {
  const { organization } = useCurrentOrg()
  const p = useBuildPath()

  return (
    <Page
      breadcrumbItems={[
        {
          label: organization?.name ?? 'Workspace',
          to: p.build(Path.Projects),
        },
        { label: 'New project' },
      ]}
      breadcrumbLinkAs={Link}
    >
      <Flex flex={1} align="center" justify="center" minH="40vh">
        <EmptyState
          icon={<Lock size={28} strokeWidth={1.5} />}
          title="You can't start a project here"
          description="Only owners and admins of this organisation can create new projects. Ask an owner or admin to spin one up — or head to your personal workspace and start one there."
        />
      </Flex>
    </Page>
  )
}
