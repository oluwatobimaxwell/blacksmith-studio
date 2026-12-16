import { Box, Grid, HStack } from '@chakra-ui/react'
import { Check, X } from 'lucide-react'
import { BrandLockup, Flex, IconButton, Text, Tooltip } from '@blacksmith/ui-kit'

/** How tall the header stands, so a panel beside the wizard can line its own header up with it. */
export const WIZARD_HEADER_HEIGHT = '68px'

export interface WizardHeaderProps {
  eyebrow: string
  /** Empty before the reader has picked a path: there is nothing to
   *  count yet, so no names and no bar. */
  steps: string[]
  currentIndex: number
  /** Share of the path finished, 0 to 1. */
  progress: number
  /** Opens a finished step. Steps it is not given for are plain. */
  onSelectStep?: (index: number) => void
  /** The furthest step that can be opened. */
  reachableIndex?: number
  onClose?: () => void
  /** What closing costs, said on the close button. */
  closeHint?: string
}

/** The steps by name, and a hairline along the bottom that fills as
 *  they finish. */
export function WizardHeader({
  eyebrow,
  steps,
  currentIndex,
  progress,
  onSelectStep,
  reachableIndex = -1,
  onClose,
  closeHint = 'Close. Your answers are saved',
}: WizardHeaderProps) {
  const hasSteps = steps.length > 0

  return (
    <Box as="header" position="relative" zIndex={2}>
      <Grid
        templateColumns={{ base: 'auto 1fr auto', md: '1fr auto 1fr' }}
        alignItems="center"
        gap="md"
        h={WIZARD_HEADER_HEIGHT}
        px={{ base: 'md', md: 'xl' }}
      >
        <BrandLockup size="sm" subtitle={eyebrow} />

        <HStack as="ol" spacing={{ md: 'md', lg: 'lg' }} role="list" display={{ base: 'none', md: 'flex' }}>
          {steps.map((label, index) => (
            <Step
              key={label}
              label={label}
              isDone={index < currentIndex}
              isCurrent={index === currentIndex}
              onSelect={
                onSelectStep && index !== currentIndex && index <= reachableIndex
                  ? () => onSelectStep(index)
                  : undefined
              }
            />
          ))}
        </HStack>

        <Flex justify="flex-end">
          {onClose && (
            <Tooltip label={closeHint} placement="left">
              <IconButton
                aria-label="Close"
                icon={<X size={16} />}
                variant="ghost"
                size="sm"
                onClick={onClose}
                color="ink.muted"
                _hover={{ bg: 'surface.subtle', color: 'ink' }}
              />
            </Tooltip>
          )}
        </Flex>
      </Grid>

      <Box position="absolute" left={0} right={0} bottom={0} h="1px" bg="border.subtle" />
      {hasSteps && (
        <Box
          position="absolute"
          left={0}
          bottom={0}
          h="1.5px"
          w={`${Math.min(Math.max(progress, 0), 1) * 100}%`}
          bg="accent"
          transition="width 0.45s cubic-bezier(0.16, 1, 0.3, 1)"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
        />
      )}
    </Box>
  )
}

function Step({
  label,
  isDone,
  isCurrent,
  onSelect,
}: {
  label: string
  isDone: boolean
  isCurrent: boolean
  onSelect?: () => void
}) {
  return (
    <HStack
      as="li"
      spacing="xs"
      aria-current={isCurrent ? 'step' : undefined}
      color={isCurrent ? 'ink' : isDone ? 'ink.muted' : 'ink.faint'}
      transition="color 0.2s ease"
    >
      {isDone && <Check size={12} strokeWidth={2.5} aria-hidden />}
      {onSelect ? (
        <Box
          as="button"
          type="button"
          onClick={onSelect}
          fontSize="12.5px"
          fontWeight={500}
          whiteSpace="nowrap"
          _hover={{ color: 'ink' }}
          _focusVisible={{ outline: 'none', boxShadow: 'ring', borderRadius: 'sm' }}
        >
          {label}
        </Box>
      ) : (
        <Text as="span" fontSize="12.5px" fontWeight={isCurrent ? 600 : 500} whiteSpace="nowrap">
          {label}
        </Text>
      )}
    </HStack>
  )
}
