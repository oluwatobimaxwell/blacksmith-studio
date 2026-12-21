import { Navigate, useLocation } from 'react-router-dom'

/** A settings modal's bare address on to its first section, keeping the page the modal was opened over, so closing it
 *  still goes back there. */
export function FirstSectionRedirect({ to }: { to: string }) {
  const { state } = useLocation()
  return <Navigate to={to} replace state={state} />
}
