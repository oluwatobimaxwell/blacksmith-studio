import { CircleAlert, Info, PauseCircle, RotateCw, ScanSearch } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Banner, IconButton, Tooltip } from '@blacksmith/ui-kit'
import { DismissibleBanner } from '@blacksmith/common/banners'
import type { SecurityNotice } from '../utils'

interface Props {
  notices: SecurityNotice[]
  onScanNow: () => void
}

const ICONS = {
  danger: <CircleAlert size={16} aria-hidden />,
  warning: <PauseCircle size={16} aria-hidden />,
  neutral: <Info size={16} aria-hidden />,
}

/** The notices over the map, one card each, the most serious first; the ones that can be put away stay away. */
export function SecurityNotices({ notices, onScanNow }: Props) {
  if (notices.length === 0) return null
  return (
    <VStack as="section" aria-label="Notices" align="stretch" spacing="sm">
      {notices.map((notice) => {
        const label = notice.variant === 'danger' ? 'Try again' : 'Scan now'
        const banner = {
          size: 'sm' as const,
          variant: notice.variant,
          icon: ICONS[notice.variant],
          title: notice.title,
          description: notice.description,
          action: notice.offersScan ? (
            <Tooltip label={label}>
              <IconButton
                aria-label={label}
                icon={
                  notice.variant === 'danger' ? (
                    <RotateCw size={15} aria-hidden />
                  ) : (
                    <ScanSearch size={15} aria-hidden />
                  )
                }
                variant="subtle"
                size="sm"
                onClick={onScanNow}
              />
            </Tooltip>
          ) : undefined,
        }
        return notice.dismissKey ? (
          <DismissibleBanner key={notice.key} dismissKey={notice.dismissKey} {...banner} />
        ) : (
          <Banner key={notice.key} {...banner} />
        )
      })}
    </VStack>
  )
}
