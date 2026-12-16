import { workTextStyles } from './work-text-styles'
import { memberTextStyles } from './member-surfaces'
import { settingsTextStyles } from './settings-styles'

/** The site's sidebar labels: `.proj b`, `.proj small` and the mono
 *  section captions. */
export const textStyles = {
  navSection: {
    fontFamily: 'mono',
    fontSize: '10px',
    color: 'ink.faint',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    fontWeight: 400,
  },
  navBrandName: {
    fontSize: '13px',
    fontWeight: 500,
    lineHeight: '1.2',
    letterSpacing: '-0.005em',
  },
  navBrandMeta: { fontSize: '9.5px', color: 'ink.faint', letterSpacing: '0.08em' },
  ...settingsTextStyles,
  ...memberTextStyles,
  ...workTextStyles,
}
