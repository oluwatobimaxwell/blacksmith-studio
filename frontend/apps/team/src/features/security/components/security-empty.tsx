import { ShieldCheck } from 'lucide-react'
import { Button, EmptyState } from '@blacksmith/ui-kit'
import type { SecurityOverview } from '@blacksmith/api'

interface Props {
  overview: SecurityOverview
  isScanning: boolean
  onScanNow: () => void
}

/** Before there is anything to show: no repository to scan, or no scan yet. */
export function SecurityEmpty({ overview, isScanning, onScanNow }: Props) {
  if (!overview.has_repository) {
    return (
      <EmptyState
        icon={<ShieldCheck size={22} aria-hidden />}
        title="Nothing to scan yet"
        description="Connect this project to a repository, and its packages and code are scanned for security problems."
      />
    )
  }
  return (
    <EmptyState
      icon={<ShieldCheck size={22} aria-hidden />}
      title={isScanning ? 'Scanning this project' : 'Not scanned yet'}
      description={
        isScanning
          ? 'Its packages and the whole history of its code are being checked. This takes a minute or two.'
          : 'Scan its packages for known vulnerabilities, and its code for committed secrets. It is scanned nightly from now on.'
      }
      action={
        <Button variant="primary" isLoading={isScanning} loadingText="Scanning" onClick={onScanNow}>
          Scan now
        </Button>
      }
    />
  )
}
