import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Button, Divider, Text } from '@blacksmith/ui-kit'
import { IdleMark } from './idle-mark'

interface EntranceProps {
  /** What this is, said in its own terms. Slotted rather than built
   *  from props: a curriculum topic and a sprint retro introduce
   *  themselves differently, and the parts they have in common are
   *  too few to be worth a shape. */
  headline: ReactNode
  /** Rows of "how this will go" — one `EntranceSetting` each. A
   *  lesson has two, a meeting has one, and a flow with nothing to
   *  decide passes none and keeps the button. */
  settings?: ReactNode
  /** Sits between the settings and the button. Where a reason the
   *  action cannot be taken belongs, so it is read before the button
   *  rather than discovered by pressing it. */
  note?: ReactNode
  /** What is still needed before the button works, said quietly: not
   *  an error, only the next thing to do. */
  hint?: ReactNode
  actionLabel: string
  onAction: () => void
  isActionDisabled?: boolean
  /** Replaces the idle mark for a flow with something true to show. */
  middle?: ReactNode
  /** A quieter way out, under the button: never a second start. */
  secondaryAction?: ReactNode
}

/**
 * The screen that stands where something has not begun yet.
 *
 * A lesson before the tutor starts talking, a meeting before you go
 * in. Both are the same errand: read what this is, check how it will
 * go, and begin.
 *
 * **Read down, act at the foot.** What this is sits at the top, how it
 * will go sits above the button that starts it, and the button is the
 * last thing on the page. The middle is left to the idle mark rather
 * than filled, because there is nothing true to put there and three
 * blocks floating in the centre of a full-height surface read as a
 * page that failed to load the rest of itself.
 *
 * **Choosing how is not the same gesture as starting.** Both screens
 * began as two large buttons where clicking one went straight in, so
 * the choice could not be reviewed, changed, or made calmly, and
 * neither screen had a single obvious action on it. How is a setting
 * here, and there is one button.
 *
 * It owns its column and nothing outside it: height comes from the
 * parent. That is what lets the same component sit inside the
 * learning shell and fill a screen with no rail on it.
 */
export function Entrance({
  headline,
  settings,
  note,
  hint,
  actionLabel,
  onAction,
  isActionDisabled = false,
  middle,
  secondaryAction,
}: EntranceProps) {
  return (
    <Flex
      direction="column"
      // `alignSelf`, and it is load-bearing. The conversation's empty
      // slot centres whatever it is given (`alignItems: center`), so a
      // column that asked to fill the height simply did not, and the
      // whole screen floated in the middle with equal nothing above and
      // below it. Stretching past that is what lets the headline sit at
      // the top and the controls at the foot.
      alignSelf="stretch"
      flex={1}
      minH={0}
      w="full"
      overflowY="auto"
      px="lg"
      py="xl"
    >
      <Flex direction="column" flex={1} minH={0} w="full" maxW="620px" mx="auto">
        {headline}

        {/* Takes the slack, so the controls sit at the foot however
            tall the surface is and however short the copy. */}
        <Flex flex={1} align="center" justify="center" py="xl" minH="120px">
          {middle ?? <IdleMark />}
        </Flex>

        <Box w="full">
          <Divider mb="md" />

          {settings}

          {note && (
            <Text fontSize="13px" color="danger" mt="md">
              {note}
            </Text>
          )}
          {hint && !note && (
            <Text fontSize="13px" color="ink.muted" mt="md">
              {hint}
            </Text>
          )}

          <Button variant="primary" size="lg" w="full" mt="lg" onClick={onAction} isDisabled={isActionDisabled}>
            {actionLabel}
          </Button>

          {secondaryAction && (
            <Flex justify="center" mt="sm">
              {secondaryAction}
            </Flex>
          )}
        </Box>
      </Flex>
    </Flex>
  )
}
