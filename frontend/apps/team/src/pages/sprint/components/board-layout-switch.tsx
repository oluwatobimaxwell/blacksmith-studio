import { SegmentedControl, type SegmentedControlOption } from '@blacksmith/ui-kit'

interface Props<T extends string> {
  value: T
  onChange: (next: T) => void
  /** The ways the page offers. */
  options: SegmentedControlOption<T>[]
}

/** The switch between a page's layouts: the Tasks tab's and the backlog's board and list, and the Flow board's three. */
export function BoardLayoutSwitch<T extends string>({ value, onChange, options }: Props<T>) {
  return (
    <SegmentedControl<T>
      ariaLabel="Layout"
      size="xs"
      isFullWidth={false}
      options={options}
      value={value}
      onChange={onChange}
      flexShrink={0}
    />
  )
}
