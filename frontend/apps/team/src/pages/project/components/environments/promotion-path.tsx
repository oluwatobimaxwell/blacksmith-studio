import { Fragment } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { EnvironmentTile } from './environment-tile'
import { PromotionLink } from './promotion-link'
import { byPage } from '@/shared/utils'

interface Props {
  /** In the order code is promoted through them. */
  environments: DeployTarget[]
  infrastructuresHref: string
}

/** The project's environments along the road to users, each a tile, and between each pair how the later stands against
 *  the earlier. */
export function PromotionPath({ environments, infrastructuresHref }: Props) {
  return (
    <Flex
      as="ul"
      listStyleType="none"
      sx={byPage({ base: { flexDirection: 'column' }, lg: { flexDirection: 'row' } })}
      align="stretch"
    >
      {environments.map((environment, index) => {
        const previous = environments[index - 1]
        return (
          <Fragment key={environment.id}>
            {previous && <PromotionLink from={previous} to={environment} />}
            <EnvironmentTile environment={environment} infrastructuresHref={infrastructuresHref} />
          </Fragment>
        )
      })}
    </Flex>
  )
}
