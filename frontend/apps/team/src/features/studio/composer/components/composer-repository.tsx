import { BookMarked } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Text, Tooltip } from '@blacksmith/ui-kit'
import { useCurrentProject } from '@/shared/hooks'
import { repositoryName } from '@/shared/utils/repository-name'

/** The project's repository under the composer, by its name, the whole name on hover: where the work goes. */
export function ComposerRepository() {
  const { project } = useCurrentProject()
  const fullName = project?.repo_full_name
  if (!fullName) return null
  return (
    <Tooltip label={fullName} placement="top" openDelay={300}>
      <Box display="inline-flex" alignItems="center" gap="6px" px="6px" h="28px" color="ink.muted" minW={0}>
        <BookMarked size={14} aria-hidden />
        <Text as="span" fontSize="12px" fontWeight={500} color="inherit" noOfLines={1} maxW="180px">
          {repositoryName(fullName)}
        </Text>
      </Box>
    </Tooltip>
  )
}
