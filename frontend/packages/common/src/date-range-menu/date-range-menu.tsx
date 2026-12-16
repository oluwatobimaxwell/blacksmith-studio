import { Flex, Popover, PopoverBody, PopoverContent, PopoverTrigger } from '@chakra-ui/react'
import { Calendar, ChevronDown } from 'lucide-react'
import { Button, Divider, Text } from '@blacksmith/ui-kit'
import type { DateRange } from '../hooks/use-date-range'
import { formatBucketLabel } from '../utils/format-bucket'
import { PRESET_LABEL } from '../utils/resolve-date-range'
import { DateTrigger } from './date-trigger'
import { OptionRow } from './option-row'

function currentLabel(range: DateRange): string {
  if (range.preset === 'custom') {
    return `${formatBucketLabel(range.dateFrom, 'day')} – ${formatBucketLabel(range.dateTo, 'day')}`
  }
  return PRESET_LABEL[range.preset]
}

/**
 * Page-header range picker: one trigger that opens a popover of the
 * page's presets plus an inline custom range. Presets whose anchor is
 * missing (no sprint to be "this sprint") are left out rather than
 * shown disabled.
 */
interface DateRangeMenuProps {
  range: DateRange
  /** `subtle` where the menu sits among a page header's ghosted actions. */
  variant?: 'secondary' | 'subtle'
}

export function DateRangeMenu({ range, variant = 'secondary' }: DateRangeMenuProps) {
  const isCustom = range.preset === 'custom'

  return (
    <Popover placement="bottom-end" closeOnBlur={!isCustom} isLazy>
      {({ onClose }) => (
        <>
          <PopoverTrigger>
            <Button variant={variant} size="sm" leftIcon={<Calendar size={14} />} rightIcon={<ChevronDown size={14} />}>
              {currentLabel(range)}
            </Button>
          </PopoverTrigger>
          <PopoverContent w="264px">
            <PopoverBody p="xs">
              <Flex direction="column" gap="1px">
                {range.options
                  .filter((option) => option.available)
                  .map((option) => (
                    <OptionRow
                      key={option.value}
                      label={option.label}
                      active={range.preset === option.value}
                      onClick={() => {
                        range.setPreset(option.value)
                        onClose()
                      }}
                    />
                  ))}
                {range.hasCustom && (
                  <OptionRow label={PRESET_LABEL.custom} active={isCustom} onClick={() => range.setPreset('custom')} />
                )}
              </Flex>

              {isCustom && (
                <>
                  <Divider my="sm" />
                  <Flex direction="column" gap="xs" px="xs" pb="6px">
                    <Text variant="eyebrow" color="ink.muted">
                      Custom range
                    </Text>
                    <Flex align="center" gap="xs">
                      <DateTrigger
                        value={range.customFrom}
                        onChange={range.setCustomFrom}
                        minDate={range.minDate}
                        maxDate={range.customTo}
                      />
                      <Text fontSize="12px" color="ink.faint" flexShrink={0}>
                        to
                      </Text>
                      <DateTrigger
                        value={range.customTo}
                        onChange={range.setCustomTo}
                        minDate={range.customFrom}
                        maxDate={range.maxDate}
                      />
                    </Flex>
                  </Flex>
                </>
              )}
            </PopoverBody>
          </PopoverContent>
        </>
      )}
    </Popover>
  )
}
