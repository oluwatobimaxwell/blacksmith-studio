/** The radar's keyframes: the sweep's turn, and the ping a blip sends out as the sweep passes it. The kit stills them
 *  for anyone who asks for less motion. */
export const RADAR_MOTION = {
  '@keyframes radar-turn': { to: { transform: 'rotate(360deg)' } },
  '@keyframes radar-ping': {
    '0%': { transform: 'scale(1)', opacity: 0.8 },
    '30%, 100%': { transform: 'scale(2.6)', opacity: 0 },
  },
}
