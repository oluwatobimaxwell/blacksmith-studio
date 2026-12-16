import { growthLayerStyles, growthTextStyles } from './growth'
import { meetingLayerStyles, meetingTextStyles } from './meeting'
import { portfolioLayerStyles, portfolioTextStyles } from './portfolio'

/** Meetings, Growth and the portfolio. */
export const memberLayerStyles = {
  ...meetingLayerStyles,
  ...growthLayerStyles,
  ...portfolioLayerStyles,
}

export const memberTextStyles = {
  ...meetingTextStyles,
  ...growthTextStyles,
  ...portfolioTextStyles,
}
