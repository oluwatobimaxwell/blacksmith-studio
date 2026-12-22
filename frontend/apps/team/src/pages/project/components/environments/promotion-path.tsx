import { RecordList } from '@blacksmith/ui-kit'
import type { DeployTarget } from '@blacksmith/api'
import { FoldingGroup } from '@blacksmith/common/folding-group'
import { EnvironmentRow } from './environment-row'

interface Props {
  /** In the order code is promoted through them. */
  environments: DeployTarget[]
  infrastructuresHref: string
}

/** The project's environments along the road to users, a row each, each saying how it stands against the one before. */
export function PromotionPath({ environments, infrastructuresHref }: Props) {
  return (
    <FoldingGroup label="Environments" count={environments.length} isOnPage>
      <RecordList
        items={environments}
        getItemKey={(environment) => environment.id}
        renderItem={(environment, index) => (
          <EnvironmentRow
            environment={environment}
            previous={environments[index - 1]}
            infrastructuresHref={infrastructuresHref}
          />
        )}
        isOnPage
      />
    </FoldingGroup>
  )
}
