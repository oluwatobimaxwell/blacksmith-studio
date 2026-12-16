import { Box } from '@chakra-ui/react'
import type { SheetCell } from './use-workbook'

/** A sheet's cells as a plain grid, its first row held at the top as the headings most sheets keep there, with row
 *  numbers down the side as a spreadsheet has them. */
export function SheetTable({ rows }: { rows: SheetCell[][] }) {
  const width = rows.reduce((most, row) => Math.max(most, row.length), 0)
  const cell = {
    px: '10px',
    py: '6px',
    borderRight: '1px solid',
    borderBottom: '1px solid',
    borderColor: 'border.subtle',
    whiteSpace: 'nowrap' as const,
    maxW: '320px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  }
  return (
    <Box as="table" fontSize="12.5px" sx={{ borderCollapse: 'separate', borderSpacing: 0 }} minW="full">
      <Box as="tbody">
        {rows.map((row, index) => (
          <Box as="tr" key={index} bg={index === 0 ? 'surface.subtle' : undefined}>
            <Box
              as="th"
              {...cell}
              position="sticky"
              left={0}
              bg="surface.subtle"
              color="ink.faint"
              fontWeight={500}
              textAlign="right"
              fontFamily="mono"
              fontSize="11px"
            >
              {index + 1}
            </Box>
            {Array.from({ length: width }, (_, column) => (
              <Box
                as={index === 0 ? 'th' : 'td'}
                key={column}
                {...cell}
                fontWeight={index === 0 ? 600 : 400}
                textAlign="left"
                position={index === 0 ? 'sticky' : undefined}
                top={index === 0 ? 0 : undefined}
                bg={index === 0 ? 'surface.subtle' : undefined}
                title={row[column] == null ? undefined : String(row[column])}
              >
                {row[column] == null ? '' : String(row[column])}
              </Box>
            ))}
          </Box>
        ))}
      </Box>
    </Box>
  )
}
