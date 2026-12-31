import { Link as RouterLink } from 'react-router-dom'
import { Box, HStack } from '@chakra-ui/react'
import { Button, SearchInput } from '@blacksmith/ui-kit'
import { Plus } from 'lucide-react'

interface ProjectsBarProps {
  term: string
  onTermChange: (term: string) => void
  /** Where starting a project begins, for someone who may; none otherwise. */
  newProjectHref: string | null
}

/** Over the projects: the search on the left, and the way to a new project on the right. */
export function ProjectsBar({ term, onTermChange, newProjectHref }: ProjectsBarProps) {
  return (
    <HStack justify="space-between" spacing="md">
      <Box w={{ base: 'full', sm: '280px' }}>
        <SearchInput
          size="sm"
          placeholder="Search for a project"
          value={term}
          onChange={(event) => onTermChange(event.target.value)}
          onClear={() => onTermChange('')}
        />
      </Box>
      {newProjectHref && (
        <Button
          as={RouterLink}
          to={newProjectHref}
          variant="primary"
          size="sm"
          leftIcon={<Plus size={14} aria-hidden />}
          flexShrink={0}
        >
          New project
        </Button>
      )}
    </HStack>
  )
}
