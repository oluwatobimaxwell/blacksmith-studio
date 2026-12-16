import { Link as RouterLink } from 'react-router-dom'
import { Breadcrumb, Text, type BreadcrumbItemData } from '@blacksmith/ui-kit'

interface Props {
  /** The sprint it is on, by name; none while it loads. */
  sprintName: string | undefined
  sprintHref: string
  code: string
}

/** Where the ticket sits, across the top of its page, in the kit's breadcrumb: its sprint, a way back to it, then its
 *  own code. */
export function TaskBarTrail({ sprintName, sprintHref, code }: Props) {
  const items: BreadcrumbItemData[] = [
    ...(sprintName ? [{ label: sprintName, to: sprintHref }] : []),
    {
      label: (
        <Text as="span" fontFamily="mono" fontWeight={600} color="ink">
          {code}
        </Text>
      ),
    },
  ]
  return <Breadcrumb items={items} linkAs={RouterLink} fontSize="13px" />
}
