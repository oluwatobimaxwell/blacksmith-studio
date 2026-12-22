import { ScanSearch } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'

/** Scanning the project now, working while a scan is under way. */
export function ScanNowButton({ isScanning, onScanNow }: { isScanning: boolean; onScanNow: () => void }) {
  return (
    <Button
      variant="primary"
      size="sm"
      leftIcon={<ScanSearch size={14} aria-hidden />}
      isLoading={isScanning}
      loadingText="Scanning"
      onClick={onScanNow}
      flexShrink={0}
    >
      Scan now
    </Button>
  )
}
