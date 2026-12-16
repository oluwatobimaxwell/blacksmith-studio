import type { SystemStyleObject } from '@chakra-ui/react'

const token = (name: string) => `var(--chakra-colors-${name.replace('.', '-')})`

/**
 * The library's colours, redrawn in the kit's. Its own themes sit on
 * `[data-theme] .diff-style-root`; the doubled `&&` is what outranks them.
 */
export const DIFF_THEME: SystemStyleObject = {
  fontFamily: 'mono',
  '&& .diff-tailwindcss-wrapper[data-theme] .diff-style-root': {
    '--diff-border--': token('border.subtle'),
    '--diff-plain-content--': token('surface.paper'),
    '--diff-plain-lineNumber--': token('surface.paper'),
    '--diff-plain-lineNumber-color--': token('ink.faint'),
    '--diff-expand-content--': token('surface.subtle'),
    '--diff-expand-lineNumber--': token('surface.subtle'),
    '--diff-expand-lineNumber-color--': token('ink.faint'),
    '--diff-empty-content--': token('surface.subtle'),
    '--diff-hunk-content--': token('surface.subtle'),
    '--diff-hunk-lineNumber--': token('surface.subtle'),
    '--diff-hunk-lineNumber-hover--': token('accent'),
    '--diff-hunk-content-color--': token('ink.faint'),
    '--diff-add-content--': token('success.soft'),
    '--diff-add-lineNumber--': token('success.soft'),
    '--diff-add-content-highlight--': token('success.line'),
    '--diff-del-content--': token('danger.soft'),
    '--diff-del-lineNumber--': token('danger.soft'),
    '--diff-del-content-highlight--': token('danger.line'),
    '--diff-add-widget--': token('brand'),
    '--diff-add-widget-color--': token('brand.contrast'),
    '--diff-multi-select-bg': token('brand'),
    '--diff-multi-select-border': token('brand'),
  },
  // Picked lines read as they do in a file: a clear tint over the row and
  // the brand's bar at the gutter, not the library's faint wash and blue.
  '&& .diff-tailwindcss-wrapper .diff-multi-select-active::after': {
    opacity: 0.22,
  },
}
