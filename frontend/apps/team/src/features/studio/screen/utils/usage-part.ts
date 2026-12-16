import { formatCompactNumber } from '@blacksmith/common'
import { usageShare } from './usage-share'

/** One kind of token as a usage tile shows it: the short count, its share of all of them, and that share for the
 *  tile's bar. */
export function usagePart(value: number, all: number): { value: string; detail: string; percent: number } {
  const percent = usageShare(value, all)
  return { value: formatCompactNumber(value), detail: `${Math.round(percent)}% of all`, percent }
}
