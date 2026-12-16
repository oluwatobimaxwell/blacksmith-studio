import { VStack } from '@chakra-ui/react'
import { CheckboxField, ConfirmModal, Text } from '@blacksmith/ui-kit'
import { RebuildImagesField } from '../../components/rebuild-images-field'
import type { BranchEnvironmentModel } from '../hooks/use-branch-environment'

/** Asked before a branch deploys: a first deploy starts from a copy of staging's data; a redeploy keeps the branch's
 *  own unless asked to copy staging's again. Either can rebuild its images from scratch. */
export function BranchDeployConfirm({ model }: { model: BranchEnvironmentModel }) {
  const { deploying } = model
  return (
    <ConfirmModal
      isOpen={deploying.isAsking}
      onClose={deploying.cancel}
      onConfirm={deploying.confirm}
      isLoading={deploying.isPending}
      title={model.isUp ? `Redeploy ${model.branch}?` : `Deploy ${model.branch}?`}
      description={
        <VStack align="stretch" spacing="md">
          <Text>
            {model.isUp
              ? "It deploys the branch's newest commit again, with the feature environment's settings and variables as they are now."
              : "It deploys the branch's newest commit to the feature environment's servers, at an address of its own, starting with a copy of staging's data."}
          </Text>
          {model.isUp && (
            <CheckboxField
              label="Copy staging's data again"
              helper="Replaces this branch's data with staging's as it is now."
              isChecked={model.copiesData}
              onChange={(event) => model.setCopiesData(event.target.checked)}
            />
          )}
          <RebuildImagesField isChecked={model.rebuilds} onChange={model.setRebuilds} />
        </VStack>
      }
      confirmLabel={model.isUp ? 'Redeploy' : 'Deploy'}
      cancelLabel="Not now"
    />
  )
}
