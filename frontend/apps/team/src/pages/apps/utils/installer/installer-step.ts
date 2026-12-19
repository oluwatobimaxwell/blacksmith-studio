/** Where adding an app has got to. A bundle is picked, uploaded and checked, then reviewed, then added; a refused
 *  bundle stays on the first step. */
export type InstallerStep = 'choose' | 'checking' | 'refused' | 'review' | 'adding' | 'done'

/** The three steps the installer shows. */
export const INSTALLER_STEPS = ['Choose', 'Review', 'Add']

/** Which of `INSTALLER_STEPS` each step belongs to. */
export const INSTALLER_STEP_INDEX: Record<InstallerStep, number> = {
  choose: 0,
  checking: 0,
  refused: 0,
  review: 1,
  adding: 2,
  done: 2,
}
