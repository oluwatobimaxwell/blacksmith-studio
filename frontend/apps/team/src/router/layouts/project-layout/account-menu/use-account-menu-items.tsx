import { useNavigate } from 'react-router-dom'
import { type ActionMenuItem } from '@blacksmith/ui-kit'
import { CircleUserRound, LifeBuoy } from 'lucide-react'
import { Path } from '@/router/paths'
import { useOpenPage } from '@/shared/hooks/use-open-page'

export function useAccountMenuItems(): ActionMenuItem[] {
  const navigate = useNavigate()
  const open = useOpenPage()

  return [
    {
      icon: <CircleUserRound size={14} />,
      label: 'Account',
      // The settings modal, over the current page.
      onClick: () => open(Path.SettingsAccount),
    },
    {
      icon: <LifeBuoy size={14} />,
      label: 'Help center',
      onClick: () => navigate(Path.Help),
    },
  ]
}
