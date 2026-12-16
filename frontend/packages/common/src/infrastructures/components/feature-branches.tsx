import { GitBranch } from 'lucide-react'
import { Box, VStack } from '@chakra-ui/react'
import { DrawerPanel, EmptyState, Heading, RecordFrame, Skeleton, Text } from '@blacksmith/ui-kit'
import { BranchEnvironment } from '../../environments/branch/components/branch-environment'
import { useFeatureBranches } from '../hooks/use-feature-branches'
import { FeatureBranchRow } from './feature-branch-row'

/** The feature environment's branches, each deployed from its work's Preview page: how each stands, and each opened
 *  beside the list as that page shows it. */
export function FeatureBranches({ projectId }: { projectId: string }) {
  const model = useFeatureBranches(projectId)
  return (
    <VStack align="stretch" spacing="sm">
      <Heading size="sm">Branches</Heading>
      <Text fontSize="13px" color="ink.muted">
        Each branch deploys from its work's Preview page in the studio, and is taken down when its pull request merges
        or closes.
      </Text>
      {model.isLoading ? (
        <Skeleton h="120px" borderRadius="lg" />
      ) : model.branches.length === 0 ? (
        <Box py="xl">
          <EmptyState
            icon={<GitBranch size={20} />}
            title="No branch deployed yet"
            description="A branch shows here once someone deploys it from its work's Preview page."
          />
        </Box>
      ) : (
        <RecordFrame>
          {model.branches.map((branch) => (
            <FeatureBranchRow key={branch.branch} branch={branch} onOpen={() => model.open(branch.branch)} />
          ))}
        </RecordFrame>
      )}
      <DrawerPanel
        isOpen={!!model.opened}
        onClose={model.close}
        eyebrow="Feature environment"
        title={model.opened}
        size="lg"
      >
        {model.opened && <BranchEnvironment projectId={projectId} branch={model.opened} />}
      </DrawerPanel>
    </VStack>
  )
}
