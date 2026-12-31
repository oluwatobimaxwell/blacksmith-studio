import { HStack } from '@chakra-ui/react'
import type { ProjectNoticesState } from '../hooks'
import { CodeSandboxNotice } from './code-sandbox-notice'
import { GithubNotice } from './github-notice'
import { WorkingNotice } from './working-notice'

/** The project's notices on one line, each folded to its face or icon: what needs fixing first, then who is working. */
export function ProjectNotices({ notices }: { notices: ProjectNoticesState }) {
  const { github, codeSandbox, working } = notices
  return (
    <HStack spacing="xs" minW={0} maxW="full">
      {github && <GithubNotice notice={github} />}
      {codeSandbox && <CodeSandboxNotice notice={codeSandbox} />}
      {working && <WorkingNotice notice={working} />}
    </HStack>
  )
}
