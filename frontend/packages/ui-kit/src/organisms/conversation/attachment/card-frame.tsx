import { Flex, type FlexProps } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { Text } from '../../../atoms/text'

interface CardFrameProps extends Omit<FlexProps, 'title'> {
  /** The kind tile on the left. */
  mark: ReactNode
  title: string
  /** Under the title, quieter. */
  meta?: string
  /** Paper against the reader's own tinted bubble, canvas against the others'. */
  isOwn: boolean
}

/** A compact card inside a message bubble: a kind tile, a title and a quiet line under it. A file or a doc the
 *  message is about. */
export function CardFrame({ mark, title, meta, isOwn, ...rest }: CardFrameProps) {
  return (
    <Flex
      align="center"
      gap="md"
      bg={isOwn ? 'surface.paper' : 'surface.canvas'}
      border="1px solid"
      borderColor="border.subtle"
      borderRadius="md"
      px="12px"
      py="10px"
      minW="220px"
      maxW="320px"
      {...rest}
    >
      {mark}
      <Flex direction="column" gap="2px" minW={0} flex={1}>
        <Text as="span" fontSize="13px" fontWeight={600} color="ink" noOfLines={1} title={title}>
          {title}
        </Text>
        {meta && (
          <Text as="span" fontSize="11px" color="ink.faint" letterSpacing="0.02em" noOfLines={1} title={meta}>
            {meta}
          </Text>
        )}
      </Flex>
    </Flex>
  )
}
