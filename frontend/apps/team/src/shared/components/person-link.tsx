import { Link as RouterLink } from 'react-router-dom'
import { Link } from '@blacksmith/ui-kit'
import type { UserBrief } from '@blacksmith/api'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { membersHref } from '@/shared/utils'

/** A person's name, leading to the project's people. */
export function PersonLink({ person }: { person: UserBrief }) {
  const p = useBuildPath()
  return (
    <Link as={RouterLink} to={membersHref(p)} color="ink" fontWeight={600}>
      {person.name}
    </Link>
  )
}
