/** The flowing of animated arrows: their dashes move one beat along, over and over, still for those who ask for less
 *  motion. Each line says how long its beat is. */
export function ArrowFlowDefs() {
  return (
    <style>{`@keyframes wb-flow{to{stroke-dashoffset:calc(-1px * var(--wb-flow))}}.wb-flow{animation:wb-flow .6s linear infinite}@media (prefers-reduced-motion: reduce){.wb-flow{animation:none}}`}</style>
  )
}
