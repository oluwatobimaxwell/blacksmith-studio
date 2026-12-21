import { forwardRef } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button, type ButtonProps } from '@blacksmith/ui-kit'

/** A filter in a page's head: the choice that holds, in a word, and a chevron. Whatever opens from it passes the
 *  rest. */
export const PageFilterButton = forwardRef<HTMLButtonElement, ButtonProps>(function PageFilterButton(props, ref) {
  return (
    <Button
      ref={ref}
      variant="ghost"
      size="sm"
      color="ink"
      rightIcon={<ChevronDown size={14} aria-hidden />}
      {...props}
    />
  )
})
