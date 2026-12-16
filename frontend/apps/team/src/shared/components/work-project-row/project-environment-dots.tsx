import type { EnvironmentGlance } from '@blacksmith/api'
import { Flex, Tooltip } from '@blacksmith/ui-kit'
import { StandingDot } from '@/shared/components/standing-dot'
import { ENVIRONMENT_STANDING_LOOK, environmentStanding } from '@/shared/utils/environment-standing'

/** A project's environments as a row of dots, each named in its tooltip; nothing for a project with none. */
export function ProjectEnvironmentDots({ environments }: { environments: EnvironmentGlance[] }) {
  if (environments.length === 0) return null
  return (
    <Flex align="center" gap="6px">
      {environments.map((environment) => {
        const reading = environmentStanding(environment)
        return (
          <Tooltip key={environment.id} label={`${environment.name}: ${reading.label}`}>
            <Flex
              as="span"
              align="center"
              justify="center"
              w="12px"
              h="12px"
              aria-label={`${environment.name}: ${reading.label}`}
            >
              <StandingDot dot={ENVIRONMENT_STANDING_LOOK[reading.standing].dot} />
            </Flex>
          </Tooltip>
        )
      })}
    </Flex>
  )
}
