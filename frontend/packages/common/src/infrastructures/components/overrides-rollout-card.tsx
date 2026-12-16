import { Info, RefreshCw } from 'lucide-react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import { Divider, SelectField, SettingsCard, Text, TextField } from '@blacksmith/ui-kit'
import type { EnvironmentOverridesModel } from '../hooks/use-environment-overrides'
import { ROLLBACK_CHOICES } from '../utils/rollback-choices'
import { ConfigSettingRow } from './config-setting-row'
import { OverrideSectionState } from './override-section-state'
import { OverrideUnit } from './override-unit'

const FIELD_W = { base: 'full', md: '180px' }

/** How a deploy replaces what runs, a row a setting, and in one line at its foot what that comes to. */
export function OverridesRolloutCard({ overrides }: { overrides: EnvironmentOverridesModel }) {
  const { register } = overrides
  return (
    <SettingsCard
      icon={<RefreshCw size={16} aria-hidden />}
      title="Rollout"
      description="How a deploy replaces what runs. An empty field keeps the default."
      action={
        <OverrideSectionState isSet={overrides.isSet('rollout')} onReset={() => overrides.resetSection('rollout')} />
      }
      footer={
        <HStack spacing="xs" color="ink.faint" align="flex-start">
          <Box pt="2px">
            <Info size={13} aria-hidden />
          </Box>
          <Text fontSize="12px" color="ink.muted">
            {overrides.rolloutSummary}.
          </Text>
        </HStack>
      }
      flush
    >
      <VStack align="stretch" spacing={0} divider={<Divider />} borderTop="1px solid" borderColor="border.subtle">
        <ConfigSettingRow
          title="Replaced at once"
          description="How many of a service are swapped for new ones together. Across servers only."
        >
          <Box w={FIELD_W}>
            <TextField
              size="sm"
              type="number"
              placeholder="1"
              aria-label="Replaced at once"
              {...register('parallelism')}
            />
          </Box>
        </ConfigSettingRow>
        <ConfigSettingRow
          title="Wait between"
          description="How long to wait before the next are replaced. Across servers only."
        >
          <Box w={FIELD_W}>
            <TextField
              size="sm"
              type="number"
              placeholder="0"
              aria-label="Wait between"
              rightElement={<OverrideUnit>s</OverrideUnit>}
              {...register('delay')}
            />
          </Box>
        </ConfigSettingRow>
        <ConfigSettingRow
          title="When an update fails"
          description="Roll back puts the old ones back; pause stops where it is. Across servers only."
        >
          <Box w={FIELD_W}>
            <SelectField
              size="sm"
              aria-label="When an update fails"
              options={ROLLBACK_CHOICES}
              {...register('rollback')}
            />
          </Box>
        </ConfigSettingRow>
        <ConfigSettingRow
          title="Health wait"
          description="How long a deploy waits for its services to be healthy before it fails."
        >
          <Box w={FIELD_W}>
            <TextField
              size="sm"
              type="number"
              placeholder="None"
              aria-label="Health wait"
              rightElement={<OverrideUnit>s</OverrideUnit>}
              {...register('healthWait')}
            />
          </Box>
        </ConfigSettingRow>
      </VStack>
    </SettingsCard>
  )
}
