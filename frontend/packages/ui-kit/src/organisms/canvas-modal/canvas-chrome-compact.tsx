import { Flex } from '@chakra-ui/react'
import { Check, Code2, Download, MoreHorizontal, RotateCw, X } from 'lucide-react'
import { ActionMenu, IconButton, type ActionMenuItem } from '../../atoms'
import { CanvasAddress } from './canvas-address'
import type { CanvasChromeProps } from './canvas-chrome'
import { stageViewportOptions } from './stage-viewports'

/**
 * The same chrome, folded for a phone.
 *
 * A phone-width bar has room for the address and two targets, so the
 * window sizes, reload, download and source go behind one menu, and
 * what stays out is what a thumb reaches for: the host's own action
 * and Close. Targets are a size up from the desktop bar — these are
 * pressed, not clicked.
 */
export function CanvasChromeCompact({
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
  const items: ActionMenuItem[] = [
    {
      groupTitle: 'Window',
      items: stageViewportOptions(designWidth).map((option) => ({
        label: option.label,
        icon: option.value === viewport ? <Check size={14} /> : option.icon,
        onClick: () => onViewportChange(option.value),
      })),
    },
    { divider: true },
    { label: 'Reload', icon: <RotateCw size={14} />, onClick: onReload },
    ...(onDownload
      ? [
          {
            label: 'Download as image',
            icon: <Download size={14} />,
            onClick: onDownload,
            isDisabled: isDownloading,
            disabledHint: 'capturing…',
          },
        ]
      : []),
    ...(canShowSource
      ? [
          {
            label: isSourceOpen ? 'Hide source' : 'View source',
            icon: <Code2 size={14} />,
            onClick: onToggleSource,
          },
        ]
      : []),
  ]

  return (
    <Flex
      align="center"
      gap="sm"
      px="sm"
      minH="48px"
      flexShrink={0}
      borderBottomWidth="1px"
      borderColor="border.subtle"
      bg="surface.subtle"
    >
      <CanvasAddress title={title} readout={readout} version={version} />
      {actions}
      <ActionMenu
        placement="bottom-end"
        trigger={
          <IconButton
            aria-label="More"
            variant="subtle"
            size="md"
            icon={<MoreHorizontal size={18} />}
            isLoading={isDownloading}
          />
        }
        items={items}
      />
      <IconButton aria-label="Close" variant="subtle" size="md" icon={<X size={18} />} onClick={onClose} />
    </Flex>
  )
}
