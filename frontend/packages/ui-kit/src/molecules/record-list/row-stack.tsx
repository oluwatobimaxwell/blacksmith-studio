import { Flex, type FlexProps } from '@chakra-ui/react'

/** A frameless list's rows: stacked close, with no card or hairlines. */
export function RowStack(props: FlexProps) {
  return <Flex direction="column" gap="2px" {...props} />
}
