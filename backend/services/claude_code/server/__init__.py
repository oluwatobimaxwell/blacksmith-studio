"""Sidecar that spawns Claude Code and feeds it instructions.

  config.py   — everything this service is configured by
  agent.py    — spawns Claude Code, streams what it does
  events.py   — SDK messages translated into flat records
  progress.py — an event sink that writes to the log
  stream.py   — an event sink that writes NDJSON to a caller
  handler.py  — HTTP routing
  __main__.py — `python -m services.claude_code.server`, the container's entrypoint

The repo it reads is user-supplied, so the agent gets read-only tools
and the workspace is mounted read-only in compose. Both halves matter:
either one alone leaves a way for a repo to act on the agent instead
of merely being read by it.
"""
