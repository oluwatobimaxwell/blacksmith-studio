# Browser notifications

Tell a developer when the studio needs them, even when they are in another tab or have no tab open.

## What notifies

| Event | Text | Opens |
|---|---|---|
| The agent asks a question or has a plan to approve | "{chat} needs your answer" + the question | the chat |
| A reply finishes | "{chat} is done" + its first line | the chat |
| A run fails | "{chat} stopped" + the reason | the chat |
| The reviewer finishes | "The reviewer approved #{n}" / "asked for changes on #{n}" | the chat |

Main-app events that already send email (sprints, meetings, mentions, docs) get push too, through the same switch per category.

## Decisions

- **One source for both.** Every browser notification is a `NotificationReceipt`, written by `NotificationDispatcher`. The tab alert and the push read the same title, body and `action_url`, so the text is written once, in a handler.
- **Studio events become notification events.** A new category `studio` (a switch in Settings → Notifications), handlers in `handlers/studio/code/`, sent by `StudioNotices` from where each moment happens: a question or plan step on the run's trail, the run's `mark` to done or failed, `ChatReview.tell`. Subject ids are `<chat>:<question>`, `<chat>:<run>` or `<chat>:<review round>`, so each notifies once. They show in the bell.
- **Email when away.** A studio notice emails only when still unread ten minutes later (`email_when_unread_after`), and only if the person is not here then. A finished reply never emails. Writing in the chat or answering its question marks its notices read, and so does a visible tab already on the chat when one arrives.
- **Here, not just connected.** An open socket is not presence: a background tab keeps one all day. A visible tab used in the last five minutes sends `here` over its socket every minute (`usePresenceBeat`); `Presence` keeps a cache mark for 150 s per `here`, and the delayed email is skipped while it stands.
- **Only when you are not looking.** No notification when a visible tab is already on that chat. Your own actions never notify you.
- **Permission is asked, never assumed.** The prompt comes from a click: "Turn on browser notifications" in Settings → Notifications, and a one-time offer in the studio the first time you leave a run working. Never on page load.

## Level 1: alerts in an open tab

- `NoticeEvents.arrived` carries the receipt's id, kind, title, body and `action_url` (today it carries only the project).
- `useBrowserNotices` listens on the user channel, mounted once per app (team and main) as `<BrowserNotices navigate={router.navigate} />`. When the tab is hidden, or on another page, it shows `new Notification(...)`, tagged with the receipt id. Click focuses the tab, navigates to `action_url` and marks the receipt read.
- Tabs agree over a `BroadcastChannel`: a visible tab on the page says so, and hidden tabs wait 300 ms for that word before showing.
- The studio offer shows over the composer while a reply is under way, until either button is clicked once.
- Steps aside when this browser has a push subscription, so nothing shows twice (comes with level 2).

## Level 2: push with no tab open

- **Keys:** a VAPID key pair in settings; the public key served to the app.
- **Model:** `PushSubscription(user, endpoint, p256dh, auth, user_agent, last_used_at)`. Endpoints to subscribe and unsubscribe.
- **Channel:** `PushChannel` beside `EmailChannel` and `InAppChannel`, called from `deliver_notification`. Sends with `pywebpush`. A 404 or 410 from the push service deletes the subscription.
- **Preferences:** `NotificationPreference.push_enabled`, per category, default on once the browser is enabled.
- **Service worker:** `public/sw.js`, registered by the app at `/`. On `push`, it skips when a visible client is already on `action_url`, else shows the notification. On `notificationclick`, it focuses an open tab or opens one at `action_url`. In dev, `mockServiceWorker.js` registers only with mocks on, so the two do not meet.
- **Browsers:** Chrome, Edge, Firefox, Safari on macOS. iPhone only once the app is added to the home screen; not pursued.

## Order

1. Studio events as receipts: category, handlers, dispatch points, bell, email when unread. Built 2026-12-09.
2. Level 1: richer `arrived`, `useBrowserNotices`, the permission offer and settings switch. Built 2026-12-09.
3. Level 2: keys, model, endpoints, `PushChannel`, `push_enabled`, `sw.js`, subscribe from settings.
4. Try it live: question, finished reply, failure, review, each with the tab hidden and with it closed.

Each step ships on its own; step 2 is useful without step 3.

## Not in scope

Mobile apps, sounds, quiet hours, a digest of studio events.
