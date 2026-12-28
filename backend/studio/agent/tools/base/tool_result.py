"""`ToolResult` — what a studio tool answers: done, refused with a sentence for the agent, or still waiting on
something (a deploy, the developer) and to be asked again."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from studio.agent.tools.base.refusal_status import RefusalStatus
from studio.agent.tools.base.tool_image import ToolImage
from studio.agent.tools.base.result_status import ResultStatus

__all__ = ['ToolResult']


@dataclass(frozen=True)
class ToolResult:
    status: ResultStatus
    data: dict[str, Any] = field(default_factory=dict)
    #: Why it was refused, for logs and tests: a short code.
    reason: str = ''
    #: What the agent reads: why it was refused, or what it is waiting on.
    message: str = ''
    #: What a waiting answer is asked again about.
    waiting_on: str = ''
    #: A picture for the agent to look at, beside the words.
    image: ToolImage | None = None

    @classmethod
    def ok(cls, **data: Any) -> ToolResult:
        return cls(ResultStatus.OK, data=data)

    @classmethod
    def shown(cls, text: str, image: ToolImage, **data: Any) -> ToolResult:
        """Words, and a picture for the agent to look at, with any fields a card reads."""
        return cls(ResultStatus.OK, data={'text': text, **data}, image=image)

    @classmethod
    def refused(cls, reason: str, message: str) -> ToolResult:
        return cls(ResultStatus.REFUSED, reason=reason, message=message)

    @classmethod
    def waiting(cls, waiting_on: str, message: str) -> ToolResult:
        return cls(ResultStatus.WAITING, waiting_on=waiting_on, message=message)

    @classmethod
    def said(cls, text: str, status: int = 200) -> ToolResult:
        """What a service that answers in words said, with the HTTP status it gave: under 400 done, else refused."""
        if status < 400:
            return cls.ok(text=text)
        return cls.refused(RefusalStatus.reason_of(status), text)

    @property
    def is_ok(self) -> bool:
        return self.status == ResultStatus.OK

    @property
    def is_waiting(self) -> bool:
        return self.status == ResultStatus.WAITING

    def to_chat(self) -> dict[str, Any]:
        """The result as the chat's agent reads it."""
        if self.status == ResultStatus.OK:
            return {'ok': True, **self.data, **({'image': self.image.to_wire()} if self.image else {})}
        if self.status == ResultStatus.WAITING:
            return {'ok': True, 'waiting': True, 'waiting_on': self.waiting_on, 'message': self.message}
        return {'ok': False, 'reason': self.reason, 'message': self.message}
