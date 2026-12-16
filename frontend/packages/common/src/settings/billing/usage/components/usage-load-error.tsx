import { BarChart3 } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { EmptyState } from '@blacksmith/ui-kit'

/** The usage report couldn't load. */
export function UsageLoadError() {
  return (
    <Flex py="lg">
      <EmptyState
        icon={<BarChart3 size={24} strokeWidth={1.5} />}
        title="Couldn't load usage"
        description="Refresh the page or try again in a moment."
      />
    </Flex>
  )
}
