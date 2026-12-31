import { Flex, SelectField } from '@blacksmith/ui-kit'
import type { StepPreset } from '../utils'
import { ExternalLinkButton } from '@/shared/components/external-link-button'

interface Props {
  preset: StepPreset
  onFill: (values: Record<string, string>) => void
}

/** What the picked service needs: its region, where there is one to pick, and where to make what the step asks for. */
export function PresetDetails({ preset, onFill }: Props) {
  if (!preset.regions && !preset.consoleUrl) return null
  return (
    <Flex direction="column" gap="sm" align="flex-start" pt="xs">
      {preset.regions && (
        <SelectField
          label="Region"
          placeholder="Choose the region"
          onChange={(event) => {
            const region = preset.regions?.find((item) => item.label === event.target.value)
            if (region) onFill(region.values)
          }}
        >
          {preset.regions.map((region) => (
            <option key={region.label} value={region.label}>
              {region.label}
            </option>
          ))}
        </SelectField>
      )}
      {preset.consoleUrl && <ExternalLinkButton href={preset.consoleUrl}>Open {preset.label}</ExternalLinkButton>}
    </Flex>
  )
}
