import type { ReactNode } from 'react'
import { Box, SimpleGrid, type SimpleGridProps } from '@chakra-ui/react'

interface KpiStripProps {
  columns?: SimpleGridProps['columns']
  children: ReactNode
}

/** The house figure strip: tiles separated by hairlines, made by a
 *  1px grid gap over a tinted ground. Fill it with `KpiTile`s. */
export function KpiStrip({ columns = { base: 2, md: 4 }, children }: KpiStripProps) {
  return (
    <Box bg="border.subtle" borderWidth="1px" borderColor="border.subtle" borderRadius="lg" overflow="hidden">
      <SimpleGrid columns={columns} gap="1px">
        {children}
      </SimpleGrid>
    </Box>
  )
}
