import { Box, Flex } from '@chakra-ui/react'
import { Text } from '../../../atoms/text'
import { SheetTable } from './sheet-table'
import { SheetTabs } from './sheet-tabs'
import { SHEET_PREVIEW_ROWS, useWorkbook } from './use-workbook'
import { ViewerSheet } from './viewer-sheet'
import { UNREADABLE_FILE } from './viewer-problem'
import { ViewerSheetStatus } from './viewer-sheet-status'

/** A spreadsheet, one sheet at a time, its cells as they read. */
export function SheetViewer({ src }: { src: string }) {
  const book = useWorkbook(src)
  return (
    <ViewerSheet isWide>
      {book.status !== 'ready' ? (
        <ViewerSheetStatus problem={book.status === 'error' ? UNREADABLE_FILE : undefined} />
      ) : (
        <Flex direction="column" h="full" minH="240px">
          <Box flex={1} minH={0} overflow="auto">
            <SheetTable rows={book.rows} />
            {book.isCut && (
              <Text fontSize="12px" color="ink.faint" px="md" py="sm">
                Showing the first {SHEET_PREVIEW_ROWS.toLocaleString()} rows. Download the file for the rest.
              </Text>
            )}
          </Box>
          {book.names.length > 1 && <SheetTabs names={book.names} open={book.open} onOpen={book.setOpen} />}
        </Flex>
      )}
    </ViewerSheet>
  )
}
