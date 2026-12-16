import type { ReactNode } from 'react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import {
  ActionDockTrigger,
  Input,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTrigger,
  Tab,
  TabList,
  TabPanel,
  TabPanels,
  Tabs,
} from '@blacksmith/ui-kit'
import { BOARD_COLOUR_NAMES, isCustomColour } from '../../elements/shared/board-colours'
import { useCustomColour } from '../../hooks/use-custom-colour'
import { colourName } from '../utils/colour-name'
import { ColourChoice } from './colour-choice'
import { ColourSpectrum } from './colour-spectrum'
import { ColourSwatch } from './colour-swatch'

interface Props {
  label: string
  /** The colour in force, by name or code; none when left out. */
  value: string | undefined
  /** The CSS colour a choice is shown in. */
  shownAs: (colour: string) => string
  nameOf?: (colour: string) => string
  choose: (colour: string | undefined) => void
  /** A first choice that takes the colour away, such as "None" or "Default". */
  none?: { label: string; shownAs?: string }
  /** Told once the picker closes. */
  onClose?: () => void
  /** More under the colours, such as how strong a fill is. */
  below?: ReactNode
  /** What the bar button shows; the colour in force when left out. */
  icon?: ReactNode
}

/** A bar button for a colour, opening a picker in the app with two tabs: the board's colours as a named list, the
 *  one in force checked, and a custom colour picked by hand on a spectrum or typed as its code. It opens on the tab
 *  the colour in force comes from. */
export function ColourPicker({
  label,
  value,
  shownAs,
  nameOf = colourName,
  choose,
  none,
  onClose,
  below,
  icon,
}: Props) {
  const custom = useCustomColour(value, choose)
  return (
    <Popover placement="bottom-start" isLazy onClose={onClose}>
      <PopoverTrigger>
        <Box onMouseDown={(event) => event.preventDefault()}>
          <ActionDockTrigger
            icon={icon ?? <ColourSwatch colour={value ? shownAs(value) : none?.shownAs} />}
            aria-label={label}
            title={label}
          />
        </Box>
      </PopoverTrigger>
      <PopoverContent w="248px" data-words-ui>
        <PopoverBody p="sm">
          <Tabs variant="pill" size="sm" isLazy defaultIndex={isCustomColour(value) ? 1 : 0}>
            <TabList w="full" mb="sm" p="2px">
              {['Colors', 'Custom'].map((name) => (
                <Tab key={name} flex={1} h="22px" py={0} fontSize="xs">
                  {name}
                </Tab>
              ))}
            </TabList>
            <TabPanels>
              <TabPanel p={0}>
                <VStack spacing={0} align="stretch" role="menu" aria-label={label}>
                  {none && (
                    <ColourChoice
                      name={none.label}
                      shown={none.shownAs}
                      isChosen={!value}
                      choose={() => choose(undefined)}
                    />
                  )}
                  {BOARD_COLOUR_NAMES.map((colour) => (
                    <ColourChoice
                      key={colour}
                      name={nameOf(colour)}
                      shown={shownAs(colour)}
                      isChosen={value === colour}
                      choose={() => choose(colour)}
                    />
                  ))}
                </VStack>
              </TabPanel>
              <TabPanel p={0}>
                <VStack spacing="sm" align="stretch">
                  <ColourSpectrum
                    hsv={custom.hsv}
                    hex={custom.hex}
                    pickShade={custom.pickShade}
                    pickHue={custom.pickHue}
                    release={custom.release}
                  />
                  <HStack spacing="xs">
                    <ColourSwatch colour={custom.hex} size={28} />
                    <Input
                      aria-label="Colour code"
                      placeholder="#3b82f6"
                      value={custom.typed}
                      onChange={(event) => custom.type(event.target.value)}
                      size="sm"
                      flex={1}
                      fontFamily="mono"
                    />
                  </HStack>
                </VStack>
              </TabPanel>
            </TabPanels>
          </Tabs>
          {below}
        </PopoverBody>
      </PopoverContent>
    </Popover>
  )
}
