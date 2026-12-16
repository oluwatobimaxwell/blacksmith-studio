import { send } from './wire'

/**
 * The events both apps track, in one place.
 *
 * The catalogue is the reuse mechanism: an event exists once, with a name
 * and a typed payload, and every call site goes through it. That is what
 * keeps `sprint_started` from also existing as `sprint_start` and
 * `sprintStarted` in three files, which is the drift that makes an analytics
 * property unreadable within a quarter.
 *
 * An app's own events extend this set (`AnalyticsEvents extends
 * SharedAnalyticsEvents`) and it builds its `track` from them with
 * `createTracker`. Names are GA4-style snake_case; params are flat
 * primitives, because that is what reaches the reports.
 */
export interface SharedAnalyticsEvents {
  /** A new account created. `method` is `'email'` (the credentials
   *  form) or `'google'` (the social button, only when Firebase says
   *  it actually created the account — a returning user signing in
   *  with Google does not fire this). */
  signed_up: { method: string; source?: string; medium?: string; campaign?: string }

  // Project work. Tracked at the mutation layer, not the button: every
  // surface that performs the action funnels through one hook, so one
  // call site counts them all — and only on success, because an
  // attempt the server refused is not a thing that happened.
  /** A planned sprint flipped to active, by the apprentice. */
  sprint_started: { sprint: string }
  /** An active sprint closed out, by the apprentice. */
  sprint_completed: { sprint: string }
  /** A proposed sprint accepted, by its owner or a manager. */
  sprint_accepted: { sprint: string }
  /** A proposed sprint turned down for the EM to refine. */
  sprint_changes_requested: { sprint: string }
  /** A task moved status. `status` is the destination. */
  task_transitioned: { task: string; status: string }
  /** A task handed to somebody, or back to nobody. */
  task_assigned: { task: string; assigned: boolean }

  // Conversation. Content never rides along — ids and shapes only.
  /** A message posted into a DM or channel. `target_agent` is the
   *  mentioned teammate's slug, empty when the message named nobody. */
  message_sent: {
    conversation: string
    target_agent: string
    has_attachments: boolean
  }
  /** A 1:1 voice call opened with a teammate. */
  voice_call_started: { agent: string }

  // In-page moves that never touch the URL — the ones page_view
  // cannot see.
  /** A task's GitHub artifact opened externally; `kind` says which
   *  (pr, branch, ...). */
  task_github_opened: { kind: string }
  /** The "done but not merged" banner's re-check, with the answer
   *  GitHub gave. */
  task_pr_status_refreshed: { task: string; status: string }
  /** A guided walkthrough opened for a reviewed task. */
  walkthrough_started: { task: string }
  walkthrough_call_started: { task: string }
  /** The sprint workflow guide consulted. */
  sprint_workflow_guide_opened: { sprint: string }
  /** The project dashboard flipped (personal ⇄ admin). `view` is the
   *  destination. */
  project_view_switched: { view: string }

  // Creating a project, step by step. The flow this instruments is
  // the one place the product is known to lose people, and until
  // these existed that was a thing somebody had noticed rather than a
  // thing anybody could count. Every screen fires `project_setup_step`
  // on arrival, so the funnel is the event's own `step` breakdown and
  // no new event is needed when a screen is added.
  /** The wizard was opened from somewhere. `surface` says where, so a
   *  dashboard tile and a first-run page can be told apart before
   *  anybody judges either. */
  project_setup_opened_from: { surface: string }
  /** The wizard opened. `resumed` is true when answers from a previous
   *  visit were restored, which is its own funnel: somebody who came
   *  back is not somebody who started. */
  project_setup_started: { resumed: boolean }
  /** A screen of the wizard arrived at. `step` is the machine state,
   *  `source` the path they are on, or empty before they pick one. */
  project_setup_step: { step: string; source: string }
  /** Which of the three ways to start they chose. The first real
   *  decision, and the one the catalogue exists to win. */
  project_setup_source_chosen: { source: string }
  /** A road map taken from the drawer. `shape` is how much of the
   *  product they are building, `backend` what the API half is written
   *  in and `frontend` what the screens are: the one decision reading a
   *  road map involves, and the split worth knowing. */
  project_setup_blueprint_taken: {
    blueprint: string
    shape: string
    backend: string
    frontend: string
  }
  /** The project row exists. `source` says which path made it, so the
   *  three can be compared on completion rather than on traffic. */
  project_setup_created: { source: string; blueprint: string }
  /** Creation was refused. `reason` is the server's sentence, which is
   *  nearly always the repository already having a project. */
  project_setup_failed: { source: string; reason: string }
  /** Left setup for the EM. `ready` is false when they pressed on
   *  without waiting for the sandbox, which is the one place this flow
   *  lets somebody past unfinished work. */
  project_setup_finished: { ready: boolean }
}

/** A typed `track` and `tracked` over one catalogue. Every tracker sends
 *  through the same wire, so which catalogue typed the call changes nothing
 *  about where it goes. */
export function createTracker<Events extends object>() {
  function track<Name extends keyof Events & string>(name: Name, params: Events[Name]): void {
    send(name, params as Record<string, unknown>)
  }

  /** A handler that tracks, then does the thing: the pattern every
   *  instrumented control repeats, as one line. */
  function tracked<Name extends keyof Events & string, Args extends unknown[]>(
    name: Name,
    params: Events[Name],
    handler?: (...args: Args) => void,
  ): (...args: Args) => void {
    return (...args) => {
      track(name, params)
      handler?.(...args)
    }
  }

  return { track, tracked }
}

/** For what `common` itself tracks. */
export const { track, tracked } = createTracker<SharedAnalyticsEvents>()
