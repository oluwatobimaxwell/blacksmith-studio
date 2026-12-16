import { useState } from 'react'
import { Flex } from '@chakra-ui/react'
import { SegmentedControl, Text } from '@blacksmith/ui-kit'
import { PLATFORM_LABELS, platformFor, type Platform, type Requirement } from '../../utils'
import { RequirementRow } from './requirement-row'

const PLATFORMS: Platform[] = ['mac', 'windows', 'linux']

/**
 * The runtimes, above both routes, because both need them.
 *
 * Neither route said this before. The CLI route carried it as an
 * aside on the line about installing the CLI; the long way said
 * nothing at all and opened with `npm install`. Either way somebody
 * found out they were missing a language when a command failed, four
 * steps after cloning.
 *
 * One machine picker for the whole block rather than three commands
 * stacked under each runtime. Nobody is on two operating systems at
 * once, and a reader scanning for the line to copy should not have to
 * pick theirs out of a list each time. It opens on the machine they
 * appear to be reading from, which is a guess they can move.
 */
export function SetupRequirements({ requirements }: { requirements: Requirement[] }) {
  const [platform, setPlatform] = useState<Platform>(() => platformFor(navigator.userAgent))

  if (requirements.length === 0) return null

  return (
    <Flex direction="column" gap="md">
      <Flex align="center" justify="space-between" gap="md" wrap="wrap">
        <Text variant="eyebrow" fontSize="10px" color="ink.faint">
          Before you start
        </Text>
        <SegmentedControl
          size="xs"
          isFullWidth={false}
          ariaLabel="Which machine you are setting up"
          options={PLATFORMS.map((value) => ({
            value,
            label: PLATFORM_LABELS[value],
          }))}
          value={platform}
          onChange={setPlatform}
        />
      </Flex>

      <Flex direction="column" gap="lg">
        {requirements.map((requirement) => (
          <RequirementRow key={requirement.id} requirement={requirement} platform={platform} />
        ))}
      </Flex>
    </Flex>
  )
}
