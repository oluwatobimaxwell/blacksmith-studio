import { Checkbox, Radio } from '@blacksmith/ui-kit'
import { OTHER_OPTION } from '../../utils/other-option'

interface Props {
  value: string
  /** Any number may be picked: a checkbox, not a radio. */
  isMulti: boolean
}

/** The radio or checkbox an option row, or the Other row, is picked with. */
export function QuestionControl({ value, isMulti }: Props) {
  const label = value === OTHER_OPTION ? 'Other' : value
  return isMulti ? (
    <Checkbox value={value} colorScheme="brand" size="sm" aria-label={label} />
  ) : (
    <Radio value={value} colorScheme="brand" size="sm" aria-label={label} />
  )
}
