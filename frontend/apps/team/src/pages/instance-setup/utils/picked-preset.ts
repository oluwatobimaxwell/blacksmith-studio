import type { StepPreset } from './step-presets'

/** The service picked: the one chosen on the page, else the first whose values the saved ones look like. */
export function pickedPreset(
  presets: StepPreset[],
  chosen: string | null,
  values: Record<string, string>,
): StepPreset | undefined {
  return chosen ? presets.find((preset) => preset.key === chosen) : presets.find((preset) => preset.matches(values))
}
