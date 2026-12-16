/**
 * Grammars `prism-react-renderer` does not ship, registered onto the
 * copy of Prism it does ship.
 *
 * Its bundle covers roughly thirty languages, which sounds ample until
 * you open a real repository: no `bash`, no `diff`, no `toml`, no
 * Dockerfile. Those are not exotic — every project we scaffold has an
 * entrypoint script, a `pyproject.toml` and a Dockerfile in it, and
 * before this they rendered as grey text while the file beside them
 * was fully coloured.
 *
 * Prism's own language components register themselves onto a global
 * `Prism`, so the vendored instance has to be put there first — which
 * `./prism-global` does, imported above the grammars because module
 * evaluation follows import order even though nothing else does. See
 * that file for why it cannot just be a line at the top of this one.
 *
 * Importing each grammar by name rather than `prismjs` whole: the
 * package is 2MB across 700 files and these thirteen are a few
 * kilobytes.
 */
import './prism-global'

import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-diff'
import 'prismjs/components/prism-toml'
import 'prismjs/components/prism-ini'
import 'prismjs/components/prism-docker'
import 'prismjs/components/prism-makefile'
import 'prismjs/components/prism-nginx'
import 'prismjs/components/prism-scss'
import 'prismjs/components/prism-less'
import 'prismjs/components/prism-ruby'
import 'prismjs/components/prism-java'
// `php` is built on Prism's templating helper, which has to be
// registered before it.
import 'prismjs/components/prism-markup-templating'
import 'prismjs/components/prism-php'

// After every grammar: fills in what they leave plain. See that file.
import './prism-refinements'

export {}
