import { useState } from 'react'
import InstanceSetupPage from '@/pages/instance-setup'
import { SETUP_CODE_STORAGE_KEY } from '@/pages/instance-setup/hooks'

/** The setup wizard past its welcome, as Ledger's owner sees it at the system check. */
export function InstanceSetupRoute() {
  useState(() => sessionStorage.setItem(SETUP_CODE_STORAGE_KEY, 'LEDG-ER00-0001'))
  return <InstanceSetupPage />
}
