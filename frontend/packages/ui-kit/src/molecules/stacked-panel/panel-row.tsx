import type { ReactNode } from 'react'
import { Flex, type FlexProps } from '../../atoms/flex'

export interface PanelRowProps extends Omit<FlexProps, 'children'> {
  children?: ReactNode
}

/** One row of a `StackedPanel`. Padding and inner rhythm only — the
 *  separator between rows belongs to the panel. */
export function PanelRow({ children, ...rest }: PanelRowProps) {
  return (
    <Flex direction="column" gap="md" py="lg" {...rest}>
      {children}
    </Flex>
  )
}
