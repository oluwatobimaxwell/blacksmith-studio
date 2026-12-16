import { useEffect, useState } from 'react'
import { hexToHsv, hsvToHex, type Hsv } from '../chrome/utils/hsv'
import { isCustomColour } from '../elements/shared/board-colours'

const START = '#3b82f6'

/** A custom colour being picked: moved through on the spectrum, shown as it moves and chosen once let go, or typed as
 *  its code and chosen once it is a whole one. The hue stays where it was when the colour has none, as grey. */
export function useCustomColour(value: string | undefined, choose: (colour: string) => void) {
  const [hsv, setHsv] = useState<Hsv>(hexToHsv(isCustomColour(value) ? value : START))
  const [typed, setTyped] = useState(isCustomColour(value) ? value : '')
  useEffect(() => {
    if (!isCustomColour(value)) return
    setTyped(value)
    setHsv((was) => (hsvToHex(was) === value ? was : hexToHsv(value)))
  }, [value])
  const hex = hsvToHex(hsv)
  const show = (next: Hsv) => {
    setHsv(next)
    setTyped(hsvToHex(next))
  }
  return {
    hsv,
    hex,
    typed,
    /** The square: saturation across, value up. */
    pickShade: (x: number, y: number) => show({ ...hsv, s: x, v: 1 - y }),
    pickHue: (x: number) => show({ ...hsv, h: x * 360 }),
    release: () => choose(hex),
    type: (text: string) => {
      const code = text.startsWith('#') ? text : `#${text}`
      setTyped(code)
      if (!isCustomColour(code)) return
      setHsv(hexToHsv(code.toLowerCase()))
      choose(code.toLowerCase())
    },
  }
}
