import { Flex } from '@chakra-ui/react'
import { AmbientBackground, Skeleton } from '@blacksmith/ui-kit'
import { JoinToolbar } from '@blacksmith/common/join-project'
import { TeamJoinForm } from './components'
import { useProjectJoin } from './hooks/use-project-join'

/** A member joining a team's project: where they work in its code, then straight in. */
export default function ProjectJoinPage() {
  const join = useProjectJoin()

  return (
    <Flex direction="column" h="screen" minH={0}>
      <AmbientBackground intensity={1.4} />
      <JoinToolbar projectName={join.projectName || undefined} title="Join the team" onClose={join.onClose} />
      {join.isLoading ? (
        <Flex direction="column" gap="md" w="full" maxW="620px" mx="auto" px="lg" py="xl">
          <Skeleton h="40px" w="160px" borderRadius="md" />
          <Skeleton h="40px" w="70%" borderRadius="md" />
          <Skeleton h="60px" borderRadius="md" />
        </Flex>
      ) : (
        <TeamJoinForm join={join} />
      )}
    </Flex>
  )
}
