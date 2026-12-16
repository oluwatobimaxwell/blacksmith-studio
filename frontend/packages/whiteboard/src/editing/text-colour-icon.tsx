/** The text colour button's mark: an "A" over a bar drawn in the colour in force. */
export function TextColourIcon({ colour }: { colour: string }) {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" strokeWidth={2} strokeLinecap="round" aria-hidden>
      <path d="m6 16 6-12 6 12M8 12h8" stroke="currentColor" strokeLinejoin="round" />
      <path d="M4 20h16" stroke={colour} strokeWidth={3} />
    </svg>
  )
}
