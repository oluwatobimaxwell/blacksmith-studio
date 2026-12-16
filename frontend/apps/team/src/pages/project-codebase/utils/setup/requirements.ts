import type { BackendFramework, Platform, ProjectShape, Requirement } from './types'

/**
 * What has to be on the machine before any of the steps below work.
 *
 * Neither route said this. The CLI route carried "Needs Node 20 or
 * newer and Python 3" on the line about installing the CLI, which is
 * the wrong place for it and the wrong amount of detail; the manual
 * route said nothing at all, so the long way opened with `npm
 * install` and no mention of where npm comes from. Somebody finds out
 * they are missing a runtime when a command fails, which is after
 * they have cloned a repository and read four steps.
 *
 * The floors are read off what the CLI actually writes rather than
 * guessed. Node comes from `blacksmith-cli`'s own `engines`
 * (`>=20.5.0`), which the Express template repeats. Python comes from
 * the Django line in the template's `requirements.txt`
 * (`django>=4.2,<6.0`): a fresh install resolves to Django 5, and
 * Django 5 does not run on anything below 3.10. FastAPI's template
 * runs on less, but its CI pins 3.12, so it gets the same floor. Java
 * comes from the CLI itself: `blacksmith init --backend spring` refuses
 * to run on anything below 17, and the template compiles for 17.
 */
const NODE_URL = 'https://nodejs.org/en/download'
const PYTHON_URL = 'https://www.python.org/downloads/'
const JAVA_URL = 'https://adoptium.net'

const NODE_INSTALL: Record<Platform, string> = {
  mac: 'brew install node',
  windows: 'winget install OpenJS.NodeJS.LTS',
  // What our own images do. Debian and Ubuntu both ship a Node too
  // old for this on anything but the newest release, and `apt install
  // nodejs` on those is a version that fails later rather than now.
  linux: 'curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -\n' + 'sudo apt install -y nodejs',
}

const PYTHON_INSTALL: Record<Platform, string> = {
  mac: 'brew install python@3.12',
  windows: 'winget install Python.Python.3.12',
  // `python3-venv` is its own package on Debian and Ubuntu, and
  // without it `python -m venv` fails on a machine that has Python.
  linux: 'sudo apt install -y python3 python3-venv python3-pip',
}

// A JDK, not a JRE: Gradle compiles the backend on their machine.
const JAVA_INSTALL: Record<Platform, string> = {
  mac: 'brew install --cask temurin@21',
  windows: 'winget install EclipseAdoptium.Temurin.21.JDK',
  // 17 rather than 21: the one every current Ubuntu LTS and Debian ships.
  linux: 'sudo apt install -y openjdk-17-jdk',
}

/** Why each Python backend needs this version. Express is not here:
 *  it runs on Node, which every shape needs anyway. */
const PYTHON_WHY: Partial<Record<BackendFramework, string>> = {
  django: 'The API is Django, and Django 5 runs on nothing older.',
  fastapi: 'The API is FastAPI, and its template is tested on 3.12.',
}

export function runtimeRequirements(shape: ProjectShape): Requirement[] {
  const needs: Requirement[] = [node(shape)]
  const pythonWhy = shape.type !== 'frontend' ? PYTHON_WHY[shape.backend] : undefined
  if (pythonWhy) {
    needs.push({
      id: 'python',
      name: 'Python',
      version: '3.10 or newer',
      why: pythonWhy,
      check: 'python3 --version',
      install: PYTHON_INSTALL,
      url: PYTHON_URL,
    })
  }
  if (shape.type !== 'frontend' && shape.backend === 'spring') {
    needs.push({
      id: 'java',
      name: 'Java',
      version: '17 or newer',
      why: 'The API is Spring Boot, and the CLI will not set it up on anything older.',
      check: 'java -version',
      install: JAVA_INSTALL,
      url: JAVA_URL,
    })
  }
  return needs
}

/** Node is needed on every shape, including the one with no
 *  JavaScript in it — the CLI is an npm package. Saying only that to
 *  somebody whose repository is all React would be strange, so the
 *  line names whichever halves of theirs actually run on it. */
function node(shape: ProjectShape): Requirement {
  return {
    id: 'node',
    name: 'Node',
    version: nodeFloor(shape),
    why: nodeWhy(shape),
    check: 'node --version',
    install: NODE_INSTALL,
    url: NODE_URL,
  }
}

/** Vue's tooling (Nuxt UI 4, the Vite plugin) wants 20.19 or 22.12;
 *  everything else the CLI writes runs on 20. */
function nodeFloor(shape: ProjectShape): string {
  return shape.type !== 'backend' && shape.frontend === 'vue' ? '20.19 or newer, or 22.12 or newer' : '20 or newer'
}

function nodeWhy(shape: ProjectShape): string {
  const runsOnIt = [
    shape.type !== 'frontend' && shape.backend === 'express' ? 'the API' : '',
    shape.type !== 'backend' ? 'Vite' : '',
  ].filter(Boolean)

  if (runsOnIt.length === 0) {
    return 'Nothing in the repository is JavaScript, but the Blacksmith ' + 'CLI is an npm package.'
  }
  const verb = runsOnIt.length > 1 ? 'run' : 'runs'
  return `${capitalise(runsOnIt.join(' and '))} ${verb} on it, and so does ` + 'the CLI.'
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** The machine they are most likely reading this on, as a starting
 *  guess the picker can be moved off. */
export function platformFor(userAgent: string): Platform {
  if (/windows/i.test(userAgent)) return 'windows'
  if (/mac os|macintosh/i.test(userAgent)) return 'mac'
  if (/linux|x11/i.test(userAgent)) return 'linux'
  return 'mac'
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  mac: 'macOS',
  windows: 'Windows',
  linux: 'Linux',
}
