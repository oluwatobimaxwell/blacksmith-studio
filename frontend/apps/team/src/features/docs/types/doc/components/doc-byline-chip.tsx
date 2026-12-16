import { forwardRef, type ReactNode } from 'react'
import { LabelChip, type LabelChipProps } from '@blacksmith/ui-kit'

/** One part of a doc's byline: a small tinted chip that opens what changes it. */
export const DocBylineChip = forwardRef<HTMLDivElement, LabelChipProps & { leading: ReactNode }>(
  function DocBylineChip(props, ref) {
    return (
      <LabelChip
        ref={ref}
        role="button"
        tabIndex={0}
        mx={0}
        px="6px"
        h="22px"
        gap="6px"
        fontSize="12.5px"
        color="ink.muted"
        bg="surface.subtle"
        _hover={{ bg: 'surface.muted', color: 'ink' }}
        {...props}
      />
    )
  },
)
