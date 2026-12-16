import { Button, Menu, MenuButton, MenuItemOption, MenuList, MenuOptionGroup } from '@blacksmith/ui-kit'
import {
  DESIGN_REVIEW_CHOICES,
  designReviewChoiceOf,
  designReviewNeededOf,
  type DesignReviewChoice,
} from '@/shared/utils'

interface TaskDesignReviewMenuProps {
  /** As stored: true, false, or null to follow the ticket's kind of work. */
  value: boolean | null
  onChange: (next: boolean | null) => void
  isDisabled?: boolean
}

/** Whether the ticket goes through design review, as a chip changed from a menu. */
export function TaskDesignReviewMenu({ value, onChange, isDisabled }: TaskDesignReviewMenuProps) {
  const choice = designReviewChoiceOf(value)
  const current = DESIGN_REVIEW_CHOICES.find((each) => each.value === choice)!
  return (
    <Menu placement="bottom-start">
      <MenuButton as={Button} variant="ghost" size="xs" isDisabled={isDisabled} color="ink.muted">
        {current.label}
      </MenuButton>
      <MenuList minW="220px">
        <MenuOptionGroup
          type="radio"
          value={choice}
          onChange={(next) => onChange(designReviewNeededOf(next as DesignReviewChoice))}
        >
          {DESIGN_REVIEW_CHOICES.map((each) => (
            <MenuItemOption key={each.value} value={each.value} fontSize="13px">
              {each.label}
            </MenuItemOption>
          ))}
        </MenuOptionGroup>
      </MenuList>
    </Menu>
  )
}
