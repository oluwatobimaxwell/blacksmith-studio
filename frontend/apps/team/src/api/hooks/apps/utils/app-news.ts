/** What Studio says on a project's channel when an outside app changed for it (`EventType.App`), as `action`. */
export const AppNews = {
  /** A dev install's CLI came or went: the project's apps read again. */
  AppsChanged: 'apps_changed',
  /** An app's screen files changed (its `app` key given): its open tabs reload. */
  ScreensChanged: 'screens_changed',
} as const
