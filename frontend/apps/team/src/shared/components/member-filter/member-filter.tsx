import { ActionMenu } from '@blacksmith/ui-kit'
import { PageFilterButton } from '@blacksmith/common/filter-menu'
import { memberLabel, type MemberOption } from '../../utils/member-filter'
import { MemberFilterChip } from './member-filter-chip'
import { MemberFilterFace } from './member-filter-face'
import { memberFilterItems } from './member-filter-items'

interface Props {
  /** Who can be picked, you first. */
  options: readonly MemberOption[]
  /** Offer the work no one holds. */
  hasUnassigned?: boolean
  /** A member's key, `MEMBER_UNASSIGNED`, or null for anyone. */
  selected: string | null
  onChange: (next: string | null) => void
  /** What it narrows, for a screen reader: "Whose tickets". */
  ariaLabel: string
  /** In a page's head, beside its other controls: a quiet button, as its other filters are. */
  isOnPage?: boolean
}

/** Narrows work to one person's, or no one's, naming who is picked with their face; the menu has anyone, then you and
 *  everyone else, then unassigned. */
export function MemberFilter({
  options,
  hasUnassigned = false,
  selected,
  onChange,
  ariaLabel,
  isOnPage = false,
}: Props) {
  const current = options.find((option) => option.key === selected) ?? null
  const label = memberLabel(selected, options)
  const face = <MemberFilterFace current={current} selected={selected} />
  const name = `${ariaLabel}: ${label}`
  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        isOnPage ? (
          <PageFilterButton leftIcon={face} iconSpacing="6px" maxW="200px" aria-label={name}>
            {label}
          </PageFilterButton>
        ) : (
          <MemberFilterChip
            face={face}
            label={label}
            hasFace={!!current}
            isNarrowed={selected !== null}
            aria-label={name}
          />
        )
      }
      items={memberFilterItems({ options, hasUnassigned, selected, onChange })}
      listProps={{ minW: '220px', maxH: '320px', overflowY: 'auto' }}
    />
  )
}
