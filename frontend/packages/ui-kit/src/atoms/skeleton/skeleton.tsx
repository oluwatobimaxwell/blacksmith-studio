import {
  Skeleton as ChakraSkeleton,
  SkeletonCircle as ChakraSkeletonCircle,
  SkeletonText as ChakraSkeletonText,
  type SkeletonProps as ChakraSkeletonProps,
  type SkeletonTextProps as ChakraSkeletonTextProps,
} from '@chakra-ui/react'
import { forwardRef } from 'react'

const DEFAULT_START = 'skeleton.start'
const DEFAULT_END = 'skeleton.end'

export type SkeletonProps = ChakraSkeletonProps
export type SkeletonTextProps = ChakraSkeletonTextProps

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { startColor, endColor, ...rest },
  ref,
) {
  return (
    <ChakraSkeleton ref={ref} startColor={startColor ?? DEFAULT_START} endColor={endColor ?? DEFAULT_END} {...rest} />
  )
})

export function SkeletonCircle({ startColor, endColor, ...rest }: SkeletonProps) {
  return <ChakraSkeletonCircle startColor={startColor ?? DEFAULT_START} endColor={endColor ?? DEFAULT_END} {...rest} />
}

export function SkeletonText({ startColor, endColor, ...rest }: SkeletonTextProps) {
  return <ChakraSkeletonText startColor={startColor ?? DEFAULT_START} endColor={endColor ?? DEFAULT_END} {...rest} />
}
