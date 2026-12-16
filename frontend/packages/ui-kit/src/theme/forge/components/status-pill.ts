/** The site's `.pill`: mono, 10px, uppercase, a 1px line over a soft fill. */
export const statusPill = {
  fontFamily: 'mono',
  fontSize: '10px',
  fontWeight: 400,
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  lineHeight: 'normal',
  px: '8px',
  py: '3px',
  borderRadius: 'pill',
  border: '1px solid',
}

export const statusIntents = {
  primary: { bg: 'brand.soft', color: 'brand.text', borderColor: 'brand.line' },
  success: { bg: 'success.soft', color: 'success', borderColor: 'success.line' },
  warning: { bg: 'warning.soft', color: 'warning', borderColor: 'warning.line' },
  danger: { bg: 'danger.soft', color: 'danger', borderColor: 'danger.line' },
  neutral: { bg: 'surface.subtle', color: 'ink.muted', borderColor: 'border' },
}
