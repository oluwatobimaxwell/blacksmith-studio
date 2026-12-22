import { AvatarStack, Flex, RecordRow } from '@blacksmith/ui-kit'
import { PlaceLink } from '@blacksmith/common/place'
import { InnerSidebarHintMark } from '@/shared/components/studio-frame'
import { sprintFaces, type SprintPageRow } from '../utils'

const MAX_FACES = 5

/** A sprint in the page's list: its name, when it runs and how far along it is under it, then who is on it and, for the
 *  one running, how it stands. */
export function SprintRow({ row }: { row: SprintPageRow }) {
  return (
    <RecordRow
      to={row.to}
      linkAs={PlaceLink}
      isOnPage
      title={row.name}
      titleAfter={row.hint && <InnerSidebarHintMark hint={row.hint} />}
      subtitle={row.line}
      end={
        row.members.length > 0 && (
          <Flex display={{ base: 'none', md: 'flex' }}>
            <AvatarStack
              items={sprintFaces(row.members)}
              max={MAX_FACES}
              size="xs"
              spacing="-6px"
              borderColor="surface.canvas"
            />
          </Flex>
        )
      }
    />
  )
}
