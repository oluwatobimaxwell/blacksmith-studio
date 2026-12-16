import { GitBranch, ScanSearch } from 'lucide-react'
import { Button, Flex, Heading, Text } from '@blacksmith/ui-kit'
import type { SecurityOverview } from '@blacksmith/api'
import type { PostureGrade } from '../utils'
import { GradeBadge } from './grade-badge'

interface Props {
  overview: SecurityOverview
  grade: PostureGrade
  isScanning: boolean
  onScanNow: () => void
}

/** Across the top of the security center: the grade, the page's name, the repository and commit watched, and
 *  scanning now. Where scanning stands is said once, over the map. */
export function SecurityBar({ overview, grade, isScanning, onScanNow }: Props) {
  const commit = overview.latest_scan?.commit_sha
  return (
    <Flex
      as="header"
      align="center"
      gap="md"
      px="xl"
      py="md"
      borderBottomWidth="1px"
      borderColor="border.subtle"
      bg="surface"
    >
      <GradeBadge grade={grade} />
      <Flex direction="column" gap="2px" flex={1} minW={0}>
        <Heading as="h1" fontSize="17px" letterSpacing="-0.02em">
          Security center
        </Heading>
        <Flex align="center" gap="6px" color="ink.faint" minW={0}>
          <GitBranch size={12} aria-hidden />
          <Text as="span" fontFamily="mono" fontSize="12px" color="inherit" noOfLines={1}>
            {overview.repository}
            {commit ? ` · ${commit.slice(0, 7)}` : ''}
          </Text>
        </Flex>
      </Flex>
      <Button
        variant="primary"
        size="sm"
        leftIcon={<ScanSearch size={14} aria-hidden />}
        isLoading={isScanning}
        loadingText="Scanning"
        onClick={onScanNow}
        flexShrink={0}
      >
        Scan now
      </Button>
    </Flex>
  )
}
