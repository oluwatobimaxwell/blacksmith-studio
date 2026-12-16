# WebSocket architecture

**Status:** proposed · **Spike:** passed on Django 5.2.17 / DRF 3.17.2 / Channels 4.3.2 / Python 3.13.12

How realtime should work across the backend and the web client, and how we
get there from what exists today.

---

## Why this exists

Two live bugs prompted it, and both are symptoms of the same shape.

**A PR review took down the sprint feed.** `apps/github/.../realtime.py` publishes
`pr_review.started` onto the `sprint.project.{id}` group. `SprintEventsConsumer`
had no `pr_review_started` method. Channels' `dispatch` raises `ValueError` for an
unhandled type, and that exception kills the socket — so every PR review dropped
the live feed for every user on that project. The frontend had `case
'pr_review.started'` wired the whole time.

**An expired token reconnects forever.** The backend closes with `4401`; the
client's `onclose` ignores close codes and retries indefinitely at 30s.
`subscribeTokens()` exists in the token store and no socket code uses it.

Neither is a typo. The first is what happens when the contract between publisher
and consumer is *a string on one side and a method name on the other, in
different apps*. The second is what happens when reconnection has no notion of
why a socket closed.

### Why they survived local testing

`CHANNEL_LAYERS` is only overridden to Redis in `production.py`. Dev and staging
run `InMemoryChannelLayer`, where the seven Celery-originated publishers write to
a different process's dict and **silently no-op**. The publisher tests also mock
`get_channel_layer` — they assert a message reached a mock, never that a consumer
could route it.

**Fix this first, independent of everything below.** Point dev and staging at
Redis. Until then, no realtime feature is genuinely exercised outside production.

---

## Two decisions that shape the rest

### 1. Events are invalidation signals, not state

`channels_redis` is fire-and-forget. No persistence, no replay; a message to a
group with no live subscriber is gone, and subscribers whose buffers overflow get
dropped. Its newer PubSub layer is *still* labelled Beta, and there is an open
memory-leak issue from 2019.

So an event may never say what a thing *is*. It says **which thing changed**, and
the client refetches over HTTP.

A dropped event then costs staleness until the next refetch, rather than a
permanently wrong cache. Today's code already does this accidentally — every
handler only calls `invalidateQueries` — and that accident is the design's real
safety net. We are making it deliberate.

This also rules out streaming full serialised payloads via DCRF's
`@model_observer` as a source of truth. Observers emit signals; HTTP carries data.

### 2. Two endpoints, not one

The goal was a single endpoint. That is right for **application messaging** and
wrong for **voice**.

| | App socket | Voice socket |
|---|---|---|
| Payload | JSON | binary PCM + JSON control |
| Lifetime | the session | one call |
| Latency | tolerant | critical |
| Auth scope | the user | one call the user owns |
| Upstream | none | relays to OpenAI/xAI |

Multiplexing latency-critical audio behind JSON on one connection buys nothing and
introduces head-of-line blocking. `/ws/voice-call/<id>/` stays as it is.

**Everything else collapses into `/ws/`.** That takes three endpoints to two, and
the two that a user holds concurrently on a project page down to one.

---

## Backend

```mermaid
graph TD
    C[Client] -->|"one socket: /ws/"| A[AppConsumer]
    A --> R{Action router}
    R -->|subscribe / unsubscribe| S[SubscriptionRegistry]
    R -->|domain actions| H["@action methods"]
    S --> G["channel layer groups"]
    P1[sprints] --> E[publish]
    P2[performance] --> E
    P3[comments] --> E
    P4[github] --> E
    P5[ai / messages] --> E
    E -->|registered events only| G
    G --> A
```

### The event registry — the fix for the whole bug class

One place declares every event that can cross the wire. A publisher cannot emit an
event that is not registered, and the consumer forwards anything registered
without needing a method per type.

```python
# apps/realtime/events.py
@dataclass(frozen=True)
class RealtimeEvent:
    """One thing that changed, addressed to a stream."""
    stream: Stream          # which subscription carries it
    type: str               # 'pr_review.started'
    payload: dict           # ids and enough to route a refetch — not state


class Stream(StrEnum):
    PROJECT = 'project'     # sprint.project.{id}
    INBOX = 'inbox'         # inbox.user.{id}
```

Publishing becomes one call, replacing six copy-pasted `_publish` functions:

```python
# services/developer/review/delivery/broadcast.py
RealtimeBus.publish(PrReviewStarted(project_id=..., pr_number=...))
```

`PrReviewStarted` is a class. Adding an event is defining one. There is no second
place to update, so there is no second place to forget — the `pr_review` failure
becomes unrepresentable rather than merely fixed.

The consumer forwards by stream, not by type:

```python
async def realtime_event(self, message: dict) -> None:
    await self.send_json(message['event'])
```

One handler. Not eight.

### Consumer structure

```
AppConsumer(GenericAsyncAPIConsumer)      # the one endpoint
  ├── permission_classes = [IsAuthenticated]
  ├── subscribe / unsubscribe             # actions, permission-checked per stream
  └── domain actions via mixins
        ├── SprintActions
        ├── InboxActions
        └── …
```

Each domain contributes a mixin of `@action` methods and a `Subscription` class
that answers one question: *may this user join this stream?* That is the
authorisation seam, and it lives in one place per domain instead of three
different patterns across three consumers.

DCRF's envelope, verified in the spike:

```
→ {"action": "subscribe", "request_id": 1, "stream": "project", "id": "<uuid>"}
← {"action": "subscribe", "request_id": 1, "response_status": 200, "errors": [], "data": {...}}

← {"action": "event", "stream": "project", "type": "pr_review.started", "payload": {...}}
```

Replies carry `request_id`; pushes do not. An unknown action returns `405` on a
live socket — proven in the spike, and the opposite of today's behaviour.

### Auth

Move it into ASGI middleware, once, replacing `authenticate_from_scope` imported
across app boundaries. Three changes worth making at the same time:

- **Token out of the query string.** It currently lands in Daphne access logs and
  every proxy log. Use the `Sec-WebSocket-Protocol` header or a first-message
  handshake.
- **Re-auth on expiry.** A socket opened with a valid token currently stays open
  forever. Close with `4401` when it expires and let the client reconnect with a
  fresh one.
- **Delete `AuthMiddlewareStack`** from `asgi.py`. It runs a session lookup on
  every connect and no consumer reads `scope['user']`.

---

## Frontend

Buy the reconnection state machine, own the rest.

**`partysocket`** as transport — actively released, drop-in `WebSocket`-compatible,
exponential backoff, and it buffers sends while disconnected. Chosen over
`react-use-websocket` (better React ergonomics, but 18 months without a commit, 95
open issues, and an unanswered React 19 question open since February 2026) and
`reconnecting-websocket` (abandoned since 2020).

```
RealtimeProvider                    one socket, one PartySocket
  ├── connection state machine      + close-code handling
  ├── pending request map           request_id → promise
  └── event dispatcher              event → query keys to invalidate

useSubscription(stream, id)         refcounted; N components, one group join
```

Four things it must do that today's code does not:

1. **Honour close codes.** `4401` triggers a token refresh and one retry, not an
   infinite loop. `subscribeTokens()` already exists; wire it.
2. **Refcount subscriptions.** `useTaskActivityStream` currently opens a *second*
   socket to a URL the layout already holds. N subscribers, one join.
3. **Validate inbound.** `zod` is already a dependency and unused on this path;
   every message is a bare `as` cast today. Validate the envelope, log and drop
   anything that fails — do not let a malformed frame reach a reducer.
4. **Add jitter.** Every client currently retries on the same schedule, so a
   deploy produces a synchronised stampede.

Cache integration stays **invalidation-first**, per React Query's own maintainer
guidance. `setQueryData` only where refetching is measurably too expensive.
WS-driven queries get `staleTime: Infinity` — the socket is the freshness
mechanism.

---

## Migration

Strangler, not big-bang. Each step ships and is reversible.

| # | Step | Ships |
|---|---|---|
| 0 | Redis channel layer in dev/staging | Realtime becomes testable outside prod |
| 1 | Event registry + `RealtimeBus.publish`, publishers migrated behind it | Six `_publish` copies gone; contract enforced |
| 2 | `AppConsumer` at `/ws/`, subscriptions, actions | New endpoint live; old ones still running |
| 3 | `RealtimeProvider` + `useSubscription` on the client | Three sockets become one |
| 4 | Retire `SprintEventsConsumer` and `InboxConsumer` | Two endpoints total |
| 5 | Auth middleware, token off the query string | — |

Voice is untouched throughout.

### Testing, which is where this went wrong before

- **Contract test**: every registered event routes to a live subscriber. This is
  the test that would have caught `pr_review`, and it cannot be satisfied by a
  mock.
- **Stop mocking `get_channel_layer`** in publisher tests. Assert a *consumer*
  received it.
- `InboxConsumer` has zero WebSocket-level tests today. Its replacement gets them.
- Client-side: reconnect, backoff, close-code handling, and refcounting have **no
  coverage at all** right now.

---

## Not doing, and why

- **socket.io** — healthy library, but it brings its own Engine.IO protocol and
  scaling adapter. We would run two Redis pub/sub systems side by side with the
  channel layer we already operate.
- **chanx** — better engineered than DCRF (Pydantic typing, generated AsyncAPI
  contract, shipping constantly) but 194 of 195 commits are from one author, and
  54 releases in 16 months. Too much for load-bearing infrastructure.
- **`dcrf-client`** — DCRF's own JS client. Last published 2021.
- **Presence** — no requirement yet. The subscription registry is where it would
  go when there is one.
- **Delivery guarantees** — explicitly out of scope. If something ever needs
  at-least-once, it wants an outbox table and HTTP, not this transport.

### The risk we are accepting

DCRF's last release was February 2025. It works on our exact stack (spike passed,
zero new transitive dependencies), it is ~2k lines of MIT-licensed adapter over
two API surfaces that have been stable for years, and vendoring it is a day's work
if it ever breaks. That is a smaller risk than the status quo, where an unhandled
message type is an outage.
