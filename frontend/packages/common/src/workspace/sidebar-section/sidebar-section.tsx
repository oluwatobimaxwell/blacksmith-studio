import type { ReactNode } from 'react'
import { ChevronRight, Info } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Flex, Text, useDisclosure, useTextStyle } from '@blacksmith/ui-kit'
import { SectionInfoDialog, type SectionInfo } from './section-info-dialog'

interface SidebarSectionProps {
  /** Omit for a group that needs no heading — a single row standing
   *  above the titled groups, where a caption repeating the row's own
   *  label would be the only thing it said. */
  title?: string
  count?: number
  viewAllTo?: string
  /** Optional explainer modal for sections that don't lead anywhere
   *  (e.g. the static menu clusters). Mutually exclusive with
   *  `viewAllTo` — only one trailing affordance per section. */
  info?: SectionInfo
  /** Drop the gap above the section. Set on the leading section in a
   *  sequence: nothing above it to space away from. */
  flushTop?: boolean
  children: ReactNode
  /** `data-*` attributes land on the section element. A section is a
   *  closed prop list, so without this a caller wanting to mark one —
   *  for a guided tour, a test, an analytics id — has to wrap it in a
   *  div and change the rail's shape for everybody. */
  [dataAttribute: `data-${string}`]: unknown
}

export function SidebarSection({
  title,
  count,
  viewAllTo,
  info,
  flushTop = false,
  children,
  ...rest
}: SidebarSectionProps) {
  const infoModal = useDisclosure()
  const captionStyle = useTextStyle('navSection')
  return (
    <Flex
      as="section"
      direction="column"
      gap="1px"
      pt={flushTop ? '0' : 'md'}
      mt={flushTop ? '0' : 'sm'}
      role="group"
      {...rest}
    >
      {title && (
        <Flex justify="space-between" align="center" px="10px" pb="6px" gap="sm">
          <Flex align="baseline" gap="6px">
            <Text as="span" sx={captionStyle}>
              {title}
            </Text>
            {count !== undefined && count > 0 && (
              <Text variant="mono" fontSize="9.5px" color="ink.faint" fontWeight="medium">
                {count}
              </Text>
            )}
          </Flex>
          {viewAllTo ? (
            <TrailingChevron viewAllTo={viewAllTo} title={title} />
          ) : info ? (
            <TrailingInfoButton title={title} onClick={infoModal.onOpen} />
          ) : null}
        </Flex>
      )}
      {children}
      {info && (
        <SectionInfoDialog
          isOpen={infoModal.isOpen}
          onClose={infoModal.onClose}
          sectionName={title ?? ''}
          info={info}
        />
      )}
    </Flex>
  )
}

function TrailingChevron({ viewAllTo, title = '' }: { viewAllTo: string; title?: string }) {
  return (
    <Flex
      as={Link}
      to={viewAllTo}
      aria-label={`View all ${title.toLowerCase()}`}
      align="center"
      justify="center"
      w="18px"
      h="18px"
      borderRadius="sm"
      color="ink.faint"
      opacity={0}
      transition="opacity 0.18s ease, color 0.18s ease, background 0.18s ease"
      _groupHover={{ opacity: 1 }}
      _hover={{ color: 'ink', bg: 'surface.subtle' }}
    >
      <ChevronRight size={12} aria-hidden strokeWidth={2} />
    </Flex>
  )
}

function TrailingInfoButton({ title = '', onClick }: { title?: string; onClick: () => void }) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      aria-label={`About ${title.toLowerCase()}`}
      align="center"
      justify="center"
      w="18px"
      h="18px"
      borderRadius="sm"
      color="ink.faint"
      opacity={0}
      transition="opacity 0.18s ease, color 0.18s ease, background 0.18s ease"
      _groupHover={{ opacity: 1 }}
      _hover={{ color: 'ink', bg: 'surface.subtle' }}
      _focusVisible={{ opacity: 1, outline: 'none' }}
    >
      <Info size={12} aria-hidden strokeWidth={2} />
    </Flex>
  )
}
