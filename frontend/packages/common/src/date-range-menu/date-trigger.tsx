import { Button, DatePicker } from '@blacksmith/ui-kit'
import { formatBucketLabel } from '../utils/format-bucket'

interface DateTriggerProps {
  value: string
  onChange: (date: string | null) => void
  minDate: string
  maxDate: string
}

export function DateTrigger({ value, onChange, minDate, maxDate }: DateTriggerProps) {
  return (
    <DatePicker
      value={value}
      onChange={onChange}
      minDate={minDate}
      maxDate={maxDate}
      allowClear={false}
      trigger={
        <Button variant="secondary" size="sm">
          {formatBucketLabel(value, 'day')}
        </Button>
      }
    />
  )
}
