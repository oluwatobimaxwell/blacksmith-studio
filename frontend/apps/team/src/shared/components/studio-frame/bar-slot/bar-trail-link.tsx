import { Link, Text } from '@blacksmith/ui-kit'
import { PlaceLink } from '@blacksmith/common/place'

/** A step back along the bar's trail, before the open page's title: "Work /". */
export function BarTrailLink({ label, to }: { label: string; to: string }) {
  return (
    <>
      <Link
        as={PlaceLink}
        to={to}
        fontSize="14px"
        color="ink.muted"
        whiteSpace="nowrap"
        _hover={{ color: 'ink', textDecoration: 'none' }}
      >
        {label}
      </Link>
      <Text as="span" fontSize="14px" color="ink.faint" aria-hidden>
        /
      </Text>
    </>
  )
}
