import { Plus, Server } from 'lucide-react'
import { Button, Skeleton } from '@blacksmith/ui-kit'
import { PageEmpty } from '../../page-empty'
import { environmentSectionHref } from '../utils/environment-sections'
import { PlaceRedirect } from '../../place'
import { useInfrastructuresScope } from '../hooks/use-infrastructures-scope'

/** The section's start: its first environment once there is one, or the way to add the first. */
export default function InfrastructuresIndex() {
  const section = useInfrastructuresScope()
  const first = section.environments[0]
  if (section.isLoading) return <Skeleton h="160px" borderRadius="lg" m="lg" />
  if (first) return <PlaceRedirect to={environmentSectionHref(section.hrefs.environment(first.id), 'overview')} />
  return (
    <PageEmpty
      icon={<Server />}
      title="No environments yet"
      description="An environment is where the project runs: production for your users, staging to try changes, one per branch, or any other you need. Add the first, then choose the servers it deploys to."
      action={
        <Button variant="primary" leftIcon={<Plus size={16} aria-hidden />} onClick={section.adding.open}>
          Add your first environment
        </Button>
      }
    />
  )
}
