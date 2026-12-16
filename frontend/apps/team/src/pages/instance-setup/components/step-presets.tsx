import type { StepPreset } from '../utils'
import { ChoiceRows } from './choice-rows'
import { PresetDetails } from './preset-details'

interface Props {
  presets: StepPreset[]
  picked: StepPreset | undefined
  onPick: (preset: StepPreset) => void
  onFill: (values: Record<string, string>) => void
}

/** The services a step knows: picking one fills in the values it always takes. */
export function StepPresets({ presets, picked, onPick, onFill }: Props) {
  return (
    <ChoiceRows
      label="Your provider"
      choices={presets.map((preset) => ({
        value: preset.key,
        title: preset.label,
        description: preset.description,
        icon: preset.icon,
      }))}
      value={picked?.key}
      onChange={(key) => {
        const preset = presets.find((item) => item.key === key)
        if (preset) onPick(preset)
      }}
    >
      {picked && <PresetDetails preset={picked} onFill={onFill} />}
    </ChoiceRows>
  )
}
