import { MoreHorizontal, Shapes, Trash2 } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { ActionMenu, IconButton, RecordRow, Text } from '@blacksmith/ui-kit'
import type { CanvasAttachment } from '@blacksmith/api'

interface AttachedCanvasRowProps {
  attachment: CanvasAttachment
  onOpen: () => void
  /** Omitted where the reader may not unfile — the row then has no
   *  kebab at all rather than a menu of one disabled item. */
  onRemove?: () => void
}

/**
 * One view filed against a piece of work: what it is called, what it
 * shows, and who filed it.
 *
 * The whole line opens it. The kebab is the only other target, because
 * unfiling is the one thing you can do to a view from here that isn't
 * looking at it — which is also why the row declares nested controls
 * and drops its chevron: a button inside a button is invalid HTML, and
 * a chevron beside a menu points at two different things.
 */
export function AttachedCanvasRow({ attachment, onOpen, onRemove }: AttachedCanvasRowProps) {
  const { canvas } = attachment

  return (
    <RecordRow
      onClick={onOpen}
      hasNestedControls={!!onRemove}
      hideChevron
      aria-label={canvas.title}
      start={
        <Box color="ink.faint" lineHeight={0} aria-hidden>
          <Shapes size={14} strokeWidth={1.75} />
        </Box>
      }
      title={canvas.title}
      subtitle={canvas.summary || undefined}
      end={
        <>
          <Text as="span" fontSize="xs" color="ink.faint" noOfLines={1}>
            {attachment.attached_by_name}
          </Text>
          {onRemove && (
            <ActionMenu
              placement="bottom-end"
              trigger={
                <IconButton
                  aria-label={`${canvas.title} actions`}
                  icon={<MoreHorizontal size={13} aria-hidden />}
                  size="xs"
                  variant="ghost"
                  color="ink.faint"
                />
              }
              items={[
                {
                  label: 'Remove from here',
                  icon: <Trash2 size={13} aria-hidden />,
                  isDanger: true,
                  onClick: onRemove,
                },
              ]}
            />
          )}
        </>
      }
    />
  )
}
