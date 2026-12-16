import { Box, Flex } from '@chakra-ui/react'
import { Code2, Download, RotateCw, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { IconButton } from '../../atoms'
import { SegmentedControl } from '../../molecules/segmented-control'
import { CanvasAddress } from './canvas-address'
import { stageViewportOptions } from './stage-viewports'
import type { StageViewport } from './use-stage-canvas'

export interface CanvasChromeProps {
  title: string
  /** The width the document was authored against. */
  designWidth: number
  viewport: StageViewport
  onViewportChange: (next: StageViewport) => void
  /** See `CanvasAddress`. */
  readout?: string
  version?: number
  onReload: () => void
  /** Save the page as an image. Absent while there is no page. */
  onDownload?: () => void
  isDownloading?: boolean
  isSourceOpen: boolean
  canShowSource: boolean
  onToggleSource: () => void
  onClose: () => void
  /** Controls the host wants in the bar, left of ours. */
  actions?: ReactNode
}

/**
 * One bar, laid out the way a browser's is: the window on the left,
 * the address in the middle, the page's controls on the right.
 *
 * One bar rather than a header over a toolbar because the reader is
 * looking at a page, and a browser gives a page one strip of chrome.
 * Everything here is an icon with its name a hover away — the labels
 * a first-time reader needs are in the tooltips. On a phone the same
 * controls fold into `CanvasChromeCompact`.
 */
export function CanvasChrome({
  title,
  designWidth,
  viewport,
  onViewportChange,
  readout,
  version,
  onReload,
  onDownload,
  isDownloading = false,
  isSourceOpen,
  canShowSource,
  onToggleSource,
  onClose,
  actions,
}: CanvasChromeProps) {
  const sourceLabel = isSourceOpen ? 'Hide source' : 'View source'

  return (
    <Flex
      align="center"
      gap="md"
      px="md"
      minH="52px"
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor="border.subtle"
      bg="surface.subtle"
    >
      <SegmentedControl<StageViewport>
        size="xs"
        isFullWidth={false}
        ariaLabel="Window size"
        value={viewport}
        onChange={onViewportChange}
        flexShrink={0}
        options={stageViewportOptions(designWidth).map((option) => ({
          value: option.value,
          label: '',
          icon: option.icon,
          ariaLabel: option.ariaLabel,
          tooltip: option.description,
        }))}
      />

      <CanvasAddress title={title} readout={readout} version={version} />

      <Flex align="center" gap="2px" flexShrink={0}>
        {actions}
        <IconButton aria-label="Reload" variant="subtle" size="sm" icon={<RotateCw size={15} />} onClick={onReload} />
        {onDownload && (
          <IconButton
            aria-label="Download as image"
            variant="subtle"
            size="sm"
            icon={<Download size={15} />}
            onClick={onDownload}
            isLoading={isDownloading}
          />
        )}
        {canShowSource && (
          <IconButton
            aria-label={sourceLabel}
            variant={isSourceOpen ? 'soft' : 'subtle'}
            size="sm"
            icon={<Code2 size={15} />}
            onClick={onToggleSource}
          />
        )}
        <Box w="1px" h="18px" bg="border.subtle" mx="xs" />
        <IconButton aria-label="Close" variant="subtle" size="sm" icon={<X size={17} />} onClick={onClose} />
      </Flex>
    </Flex>
  )
}
