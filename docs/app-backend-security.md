# App backend security

**Status:** built · **Builds on:** [the apps framework](apps-framework.md) (app backends,
events, dev installs, the tunnel), the launcher (`backend/services/launcher`)

An app's backend answers only Studio. Today it trusts any request that carries an `X-Studio-Token` header, and takes
any POST to `/studio/events` as an event, and the person and project it acts for are headers anyone can set. Its
storage is the app's own, not the person's, so a forged request reads and writes the app's data as anyone.

Who can send one:

- **Hosted backends:** app servers joined the sandbox network, which is internal, with no route to the internet, but
  whose containers reach each other, so a chat sandbox running any code could call any app server on it. Step 1 moved
  them to a network of their own.
- **Dev installs:** `blacksmith-apps dev` starts the backend with `listen()`, which binds every interface, so anyone on
  the developer's network can call it.

## Decisions

- **Every call is signed.** Studio signs each request it sends a backend (a screen's call, a tool call, an event) with
  HMAC-SHA256 over the method, the path with its query, the time and the body's hash, in `X-Studio-Signature` and
  `X-Studio-Time`. The person's token, the project and the person stay as headers, covered by the signature.
- **The SDK refuses what is not signed.** `AppServer` checks the signature before anything else, events included, and
  answers 401 to a request that is unsigned, wrongly signed, or more than 5 minutes off Studio's time. A replay within
  that window can only repeat a call Studio made; events are already taken once by their delivery id.
- **Each backend has its own key.** Studio derives it from its own secret and the backend's id and secret hash, so it
  is stored nowhere and changes whenever the backend starts again. Studio gives it to the container as it boots, with
  its code, and the container passes it to the app as `STUDIO_CALL_KEY`, which the SDK reads.
- **App servers get a network of their own.** The launcher puts app servers on an internal network of their own, which
  only Studio's backend and the apps' egress proxy join, so no chat sandbox can reach one. This also covers versions
  uploaded before the SDK checked signatures, which keep the SDK they were built with until uploaded again.
- **Dev installs answer only the CLI.** `blacksmith-apps dev` starts the backend bound to `127.0.0.1` with a key it
  makes for that run, and signs each request it passes on from the tunnel. The tunnel to Studio stays signed in with the
  developer's key, as now.
- **Studio says when an app is behind.** An installed version whose SDK does not check signatures shows "Upload again
  to update its security" on the app's page, for whoever can upload it. Studio tells at upload: a server that checks
  carries the signature header's name in its files under `server/`. Dev installs never show it.

## Steps

1. Network: app servers on their own internal network, joined by Studio's backend and the egress proxy.
2. Signing: Studio signs every call to a backend; the boot answer gives the key; the SDK checks it and refuses the
   rest.
3. Dev: `dev` binds the backend to `127.0.0.1` and signs what it passes on.
4. The notice for versions built before signing.

## Not in scope

- Encrypting what passes between Studio and a backend on its own network.
- Rotating keys on a schedule; a backend's key changes as it restarts.
