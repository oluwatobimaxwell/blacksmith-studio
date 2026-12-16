import type { ReactNode } from 'react'
import { ListTree } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Popover, PopoverContent, PopoverTrigger } from '@blacksmith/ui-kit'
import { BarIconButton } from '@/shared/components/studio-frame'
import type { StudioSideState } from '../../hooks/use-studio-side'
import { isPaneShown } from '../../utils/studio-side'

interface Props {
  side: StudioSideState
  /** What the details column shows, shown here in a popover while the tabs have the side. */
  details?: ReactNode
}

/** Shows or hides the details beside the chat. While the tabs are open it keeps them, and opens the details in a
 *  popover under it instead. */
export function DetailsSwitch({ side, details }: Props) {
  const hasDetails = side.side === 'details'
  if (!isPaneShown(side.side) || !details || side.isPhone) {
    return (
      <BarIconButton
        label={hasDetails ? 'Hide the details' : 'Show the details'}
        icon={<ListTree size={17} />}
        isActive={hasDetails}
        onClick={side.toggleDetails}
      />
    )
  }
  return (
    <Popover placement="bottom-end" isLazy>
      {({ isOpen }) => (
        <>
          <PopoverTrigger>
            <BarIconButton label="Show the details" icon={<ListTree size={17} />} isActive={isOpen} />
          </PopoverTrigger>
          <PopoverContent
            w="380px"
            p={0}
            overflow="hidden"
            borderRadius="xl"
            boxShadow="lg"
            _focus={{ outline: 'none' }}
          >
            {/* The popover is drawn on the cards' own ground; set them on the page's, so they stand out as in the column. */}
            <Box
              maxH="min(72vh, 720px)"
              overflowY="auto"
              sx={{ '--chakra-colors-surface-paper': 'var(--chakra-colors-surface-canvas)' }}
            >
              {details}
            </Box>
          </PopoverContent>
        </>
      )}
    </Popover>
  )
}
