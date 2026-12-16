import type { SystemStyleObject } from '@chakra-ui/react'

/** The class the colour mode script puts on the body before paint. Unlike data-theme, a part of the page held dark (a
 *  wallpaper) does not change it, so styles keyed on it follow the visitor's choice everywhere. */
export const IN_LIGHT = '.chakra-ui-light &'

/** Shown only in the mode it was made for, so a capture of the studio matches the site around it. */
export const ONLY_IN_DARK: SystemStyleObject = { [IN_LIGHT]: { display: 'none' } }
export const ONLY_IN_LIGHT: SystemStyleObject = { display: 'none', [IN_LIGHT]: { display: 'block' } }
