import { SegmentedControl } from '@blacksmith/ui-kit'
import type { RepoSource } from '../types'
import { REPO_SOURCE_OPTIONS } from '../utils'

interface Props {
  value: RepoSource
  onChange: (source: RepoSource) => void
}

/** A repository they have, or a new one: one control, one side pressed. */
export function RepoSourceChoice({ value, onChange }: Props) {
  return (
    <SegmentedControl
      ariaLabel="Repository"
      size="md"
      options={REPO_SOURCE_OPTIONS}
      value={value}
      onChange={onChange}
      w="full"
    />
  )
}
