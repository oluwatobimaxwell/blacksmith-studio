import { X } from 'lucide-react'
import { IconButton } from '@blacksmith/ui-kit'
import { iconButtonLook } from '@blacksmith/common'

/** Closes the inner sidebar's sheet on a phone, where it stands in for the fold toggle. */
export function InnerSidebarSheetClose({ onClose }: { onClose: () => void }) {
  return (
    <IconButton
      aria-label="Close the sidebar"
      {...iconButtonLook('bar', false)}
      icon={<X size={16} aria-hidden />}
      onClick={onClose}
    />
  )
}
