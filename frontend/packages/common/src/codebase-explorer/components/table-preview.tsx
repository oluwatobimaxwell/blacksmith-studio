import { Box } from '@chakra-ui/react'
import { Table, TableContainer, Tbody, Td, Text, Th, Thead, Tr } from '@blacksmith/ui-kit'
import { parseDelimited } from '../utils'

/** A CSV or TSV as a table, as far as the parser reads it. */
export function TablePreview({ content, path }: { content: string; path: string }) {
  const table = parseDelimited(content, path.endsWith('.tsv') ? '\t' : ',')

  if (table.header.length === 0) {
    return (
      <Text fontSize="12.5px" color="ink.faint" p="md">
        There are no rows in this file.
      </Text>
    )
  }

  return (
    <Box>
      <TableContainer>
        <Table size="sm" variant="simple">
          <Thead>
            <Tr>
              {table.header.map((cell, i) => (
                <Th key={i} fontSize="11px">
                  {cell}
                </Th>
              ))}
            </Tr>
          </Thead>
          <Tbody>
            {table.rows.map((row, i) => (
              <Tr key={i}>
                {/* Keyed on the header so a short row still lines up
                    under the columns it does have. */}
                {table.header.map((_, column) => (
                  <Td key={column} fontSize="12px" fontFamily="mono">
                    {row[column] ?? ''}
                  </Td>
                ))}
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>

      {table.truncated && (
        <Text fontSize="11px" color="ink.faint" px="md" py="sm">
          Showing the first {table.rows.length} rows. Open the file as code to read the rest.
        </Text>
      )}
    </Box>
  )
}
