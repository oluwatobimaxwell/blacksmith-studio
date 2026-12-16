import { VStack } from '@chakra-ui/react'
import { Flex, Heading, Text } from '@blacksmith/ui-kit'
import { BranchEnvironment } from '@blacksmith/common/environments'
import { useCurrentProject } from '@/shared/hooks'
import { PREVIEW_POINTS } from '../../utils/preview-points'
import { type StudioBranch } from '../../../utils/studio-branch'
import { ReadingColumn } from '../../../screen/components/layout/reading-column'
import { PreviewPointRow } from './preview-point-row'

/** The Preview page: this work's branch on a feature environment of its own, deployed, followed and opened from here;
 *  until it first deploys, what a feature environment is for and what deploying it does. */
export function PreviewView({ work }: { work: StudioBranch }) {
  const { projectId } = useCurrentProject()
  return (
    <ReadingColumn>
      <Flex direction="column" gap="xl" py="lg">
        <BranchEnvironment
          projectId={projectId}
          branch={work.branch}
          intro={
            <VStack align="flex-start" spacing="sm">
              <Heading size="lg" color="ink">
                Try this change live, before it merges
              </Heading>
              <Text variant="lede">
                A feature environment puts this branch on an environment of its own, so you and your reviewers can use
                the change rather than read it.
              </Text>
            </VStack>
          }
          beforeFirstDeploy={
            <VStack align="stretch" spacing="lg">
              {PREVIEW_POINTS.map((point) => (
                <PreviewPointRow key={point.title} point={point} />
              ))}
            </VStack>
          }
        />
      </Flex>
    </ReadingColumn>
  )
}
