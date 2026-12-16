import type { ReactNode } from 'react'
import { SearchX } from 'lucide-react'
import { Box, VStack } from '@chakra-ui/react'
import { Divider, EmptyState, Flex, SearchInput, SegmentedControl, Skeleton, Surface } from '@blacksmith/ui-kit'
import type { DeploymentListModel } from '../hooks/use-deployment-list'
import type { DeploymentFilter } from '../utils/deployment-days'
import { DeploymentDay } from './deployment-day'

interface Props {
  tab: DeploymentListModel
  /** Shown before there is any deploy. */
  empty: ReactNode
}

/** Deploys by day on a timeline, narrowed by how they ended and by what was typed; or, before any, `empty`. */
export function DeploymentsList({ tab, empty }: Props) {
  if (tab.isLoading) return <Skeleton h="220px" borderRadius="lg" />
  if (tab.total === 0) return <>{empty}</>

  return (
    <Surface borderRadius="xl" p={0} overflow="hidden">
      <Flex
        direction={{ base: 'column', md: 'row' }}
        align={{ base: 'stretch', md: 'center' }}
        justify="space-between"
        gap="sm"
        px="lg"
        py="md"
      >
        <Box flex={1} maxW={{ md: '320px' }}>
          <SearchInput
            size="sm"
            placeholder="Search commits, branches, people"
            value={tab.query}
            onChange={(event) => tab.setQuery(event.target.value)}
            onClear={() => tab.setQuery('')}
          />
        </Box>
        <SegmentedControl<DeploymentFilter>
          options={tab.filters}
          value={tab.filter}
          onChange={tab.setFilter}
          size="sm"
          ariaLabel="Which deploys"
          isFullWidth={false}
        />
      </Flex>
      <VStack
        align="stretch"
        spacing={0}
        divider={<Divider />}
        borderTop="1px solid"
        borderColor="border.subtle"
        pb="xs"
      >
        {tab.days.length === 0 ? (
          <EmptyState
            icon={<SearchX />}
            title="No deploys match"
            description="Try another word, or show every deploy."
            py="xl"
          />
        ) : (
          tab.days.map((day) => <DeploymentDay key={day.label} day={day} hrefOf={tab.hrefOf} liveIds={tab.liveIds} />)
        )}
      </VStack>
    </Surface>
  )
}
