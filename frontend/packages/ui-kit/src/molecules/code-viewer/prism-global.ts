/**
 * Puts `prism-react-renderer`'s bundled Prism where Prism's own
 * language components expect to find it.
 *
 * Its own module rather than the top of `register-languages`, and
 * that is not tidiness. `import` statements are hoisted and evaluated
 * before any statement in the importing module's body, so an
 * assignment written above the grammar imports still runs after them
 * — the grammars throw `ReferenceError: Prism is not defined` and the
 * viewer silently loses every language it was meant to gain. A module
 * imported first, on the other hand, is fully evaluated first.
 */
import { Prism } from 'prism-react-renderer'

;(globalThis as { Prism?: unknown }).Prism = Prism

export {}
