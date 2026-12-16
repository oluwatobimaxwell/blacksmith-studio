import { defineStyleConfig } from '@chakra-ui/react'

/**
 * Pill — small interactive chip or tonal tag.
 *
 * Two flavours live in the same component:
 *   - **Toggle pills** (`rest` / `active`) — filter chips, view
 *     pickers, anything with a selected state. `active` inverts to
 *     ink-on-paper.
 *   - **Tonal tags** (`primary` / `success` / `warning` / `danger` /
 *     `neutral`) — static status chips. Same colour ramps as `Badge`
 *     so the two feel like siblings, with softer typography (no
 *     uppercase, larger).
 */
export const Pill = defineStyleConfig({
  baseStyle: {
    fontFamily: 'body',
    fontWeight: 500,
    letterSpacing: '-0.005em',
    lineHeight: '1',
    borderRadius: 'full',
    border: '1px solid',
    display: 'inline-flex',
    alignItems: 'center',
    gap: 1.5,
    userSelect: 'none',
    transition: 'background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease, box-shadow 0.12s ease',
    _focusVisible: {
      boxShadow: 'focus',
      outline: 'none',
    },
    _disabled: {
      opacity: 0.5,
      cursor: 'not-allowed',
      _hover: { bg: 'inherit', borderColor: 'inherit', color: 'inherit' },
    },
  },
  sizes: {
    sm: { fontSize: '11.5px', px: '10px', py: '4px' },
    md: { fontSize: '13px', px: '12px', py: '6px' },
  },
  variants: {
    // ── Interactive: toggle states ──────────────────────────────────
    rest: {
      bg: 'surface.paper',
      color: 'ink.muted',
      borderColor: 'border.subtle',
      cursor: 'pointer',
      _hover: { borderColor: 'border', color: 'ink' },
    },
    active: {
      bg: 'ink',
      color: 'surface.paper',
      borderColor: 'ink',
      cursor: 'pointer',
      boxShadow: 'xs',
    },
    // ── Tonal: tag-style (mirror Badge intents) ─────────────────────
    primary: {
      bg: 'accent.soft',
      color: 'accent.text',
      borderColor: 'accent.line',
    },
    success: {
      bg: 'success.soft',
      color: 'success',
      borderColor: 'success.line',
    },
    warning: {
      bg: 'warning.soft',
      color: 'warning',
      borderColor: 'warning.line',
    },
    danger: {
      bg: 'danger.soft',
      color: 'danger',
      borderColor: 'danger.line',
    },
    neutral: {
      bg: 'surface.subtle',
      color: 'ink.subtle',
      borderColor: 'border',
    },
  },
  defaultProps: {
    variant: 'rest',
    size: 'sm',
  },
})
