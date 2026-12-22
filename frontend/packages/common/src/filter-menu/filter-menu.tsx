import { Check } from 'lucide-react'
import { ActionMenu } from '@blacksmith/ui-kit'
import { FilterChipTrigger } from './filter-chip-trigger'
import { PageFilterButton } from './page-filter-button'
import type { FilterOption } from './types'

interface Props {
  /** What it filters by, on the chip: "Sprint". */
  label: string
  options: FilterOption[]
  value: string
  onChange: (value: string) => void
  /** In a page's head, beside its other controls: the choice alone, as a quiet button. */
  isOnPage?: boolean
}

/** One filter that opens its choices, as a chip, or as a quiet button in a page's head. */
export function FilterMenu({ label, options, value, onChange, isOnPage = false }: Props) {
  const option = options.find((each) => each.value === value) ?? options[0]
  const current = option?.short ?? option?.label
  const name = `${label}: ${option?.label ?? ''}`
  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        isOnPage ? (
          <PageFilterButton aria-label={name}>{current}</PageFilterButton>
        ) : (
          <FilterChipTrigger label={label} current={current} isActive={value !== ''} aria-label={name} />
        )
      }
      items={options.map((each) => ({
        label: each.label,
        command: each.value === value ? <Check size={14} aria-hidden /> : undefined,
        onClick: () => onChange(each.value),
      }))}
      listProps={{ minW: '220px', maxH: '320px', overflowY: 'auto' }}
    />
  )
}
