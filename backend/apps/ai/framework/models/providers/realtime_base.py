"""`RealtimeProvider` — sibling of `LLMProvider` for voice / streaming.

Where `LLMProvider.generate` is a one-shot text turn, a realtime
provider has two pathways:

  - `mint_session` — browser connects to the provider directly with an
    ephemeral token (low latency, no server hop). Used for plain voice
    calls where we don't need to inspect the stream.
  - `open_bridge` — server proxies a WebSocket between browser and
    provider when we need to read / persist / intercept events
    server-side (transcript persistence, voice tool dispatch, mid-call
    persona swap on group meetings).

The return type of `open_bridge` is intentionally vendor-specific for
now — the voice consumer speaks the provider's native event protocol.
A `RealtimeBridge` wrapper normalising events lands when we add a
second realtime provider; today OpenAI is the only one.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any, ClassVar

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

    from apps.ai.framework.agent import BaseAgent


class RealtimeSessionError(RuntimeError):
    """The realtime provider couldn't mint or open a session — missing
    API key, upstream non-2xx, transport failure. The view layer maps
    this to 503 so the FE shows "voice is unavailable" rather than a
    generic 500."""


@dataclass(frozen=True)
class RealtimeSession:
    """Ephemeral client secret + echoed session metadata. The browser
    uses `client_secret` to open a direct WebSocket to the provider;
    `model` / `voice` are what the provider actually accepted (we echo
    them back to the FE so the call row records the truth, not what we
    requested)."""

    client_secret: str
    expires_at: int
    model: str
    voice: str


class RealtimeProvider(ABC):
    vendor: ClassVar[str]
    default_model: ClassVar[str]
    default_voice: ClassVar[str]

    @abstractmethod
    def mint_session(
        self,
        agent: 'BaseAgent',
        *,
        model: str = '',
        voice: str = '',
        user: 'CustomUser | None' = None,
        project: 'Project | None' = None,
        extra_instructions: str = '',
    ) -> RealtimeSession: ...

    @abstractmethod
    async def open_bridge(
        self,
        agent: 'BaseAgent',
        *,
        model: str = '',
        voice: str = '',
        user: 'CustomUser | None' = None,
        project: 'Project | None' = None,
        extra_instructions: str = '',
    ) -> Any: ...

    @abstractmethod
    async def send_event(self, bridge: Any, payload: dict[str, Any]) -> None:
        """Send one protocol event on a bridge opened by `open_bridge`.
        The event shape is provider-specific (today: OpenAI Realtime
        events like `session.update`, `response.create`, etc)."""

    @abstractmethod
    def build_session_update(
        self,
        *,
        instructions: str | None = None,
        voice: str | None = None,
    ) -> dict[str, Any]:
        """Compose a `session.update` payload that swaps instructions
        and/or voice mid-call. Provider-specific shape; the consumer
        sends it via `send_event`. Fields left as `None` are omitted
        so unrelated session state isn't overwritten."""
