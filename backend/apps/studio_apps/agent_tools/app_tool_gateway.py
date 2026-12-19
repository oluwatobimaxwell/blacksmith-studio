"""`AppToolGateway` — Studio as the MCP server an agent sees for one app."""

from __future__ import annotations

from typing import Any, ClassVar

from apps.studio_apps.agent_tools.app_mcp_client import AppMcpClient
from apps.studio_apps.agent_tools.app_skill_tool import AppSkillTool
from apps.studio_apps.agent_tools.app_tool_catalog import AppToolCatalog
from apps.studio_apps.agent_tools.app_tool_unanswered import AppToolUnanswered
from apps.studio_apps.models import AppAuditAction, AppAuditOutcome, AppBackend, ToolCaller
from apps.studio_apps.services.app_audit import AppAudit
from apps.studio_apps.tokens import AppCaller

__all__ = ['AppToolGateway']


class AppToolGateway:
    """It answers the protocol itself, lists what `AppToolCatalog` gives, reads skills, and passes a call to one of
    the app's tools on to its backend as the person. A tool not declared for who calls is refused here, never passed
    on."""

    PROTOCOL: ClassVar[str] = '2025-06-18'
    NOT_ITS: ClassVar[str] = 'This app has no such tool for you to call.'
    NOT_RUNNING: ClassVar[str] = "This app's backend is not running, so its tool was not called. Try again shortly."
    UNANSWERED: ClassVar[str] = "This app's backend did not answer the call."

    def __init__(self, caller: AppCaller, *, by: str = ToolCaller.AGENT) -> None:
        self.caller = caller
        self._by = by

    def relay(self, payload: Any) -> Any:
        """The answers to one JSON-RPC message or a batch; none for notifications alone."""
        batch = payload if isinstance(payload, list) else [payload]
        answers = [answer for message in batch if (answer := self._answer(message)) is not None]
        if isinstance(payload, list):
            return answers or None
        return answers[0] if answers else None

    def call(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        """One tool's MCP result, kept in the app's audit log with who called it and the arguments' names."""
        result, outcome = self._called(name, arguments)
        details = {'by': self._by, 'arguments': sorted(arguments)}
        AppAudit().called(self.caller, AppAuditAction.TOOL_CALL, name, outcome, details)
        return result

    def _called(self, name: str, arguments: dict[str, Any]) -> tuple[dict[str, Any], str]:
        installation = self.caller.installation
        declared = installation.version.declared
        if name == AppSkillTool.NAME and installation.version.skills:
            return AppSkillTool().answer(installation.version, arguments), AppAuditOutcome.DONE
        if name not in {tool.name for tool in declared.tools_for(self._by)}:
            return self._failed(self.NOT_ITS), AppAuditOutcome.REFUSED
        backend = AppBackend.serving(installation)
        if backend is None:
            return self._failed(self.NOT_RUNNING), AppAuditOutcome.FAILED
        try:
            result = AppMcpClient().ask(backend, self.caller, 'tools/call', {'name': name, 'arguments': arguments})
        except AppToolUnanswered:
            return self._failed(self.UNANSWERED), AppAuditOutcome.FAILED
        content = result.get('content')
        failed = bool(result.get('isError'))
        answered = {'content': content if isinstance(content, list) else [], 'isError': failed}
        return answered, AppAuditOutcome.FAILED if failed else AppAuditOutcome.DONE

    def _answer(self, message: Any) -> dict[str, Any] | None:
        if not isinstance(message, dict) or 'id' not in message:
            return None
        method, params = message.get('method'), message.get('params') or {}
        if method == 'initialize':
            result = self._initialized(params)
        elif method == 'ping':
            result = {}
        elif method == 'tools/list':
            result = {'tools': AppToolCatalog().tools(self.caller)}
        elif method == 'tools/call':
            result = self.call(str(params.get('name') or ''), params.get('arguments') or {})
        else:
            return {'jsonrpc': '2.0', 'id': message['id'], 'error': {'code': -32601, 'message': 'Method not found.'}}
        return {'jsonrpc': '2.0', 'id': message['id'], 'result': result}

    def _initialized(self, params: dict[str, Any]) -> dict[str, Any]:
        installation = self.caller.installation
        return {
            'protocolVersion': params.get('protocolVersion') or self.PROTOCOL,
            'capabilities': {'tools': {}},
            'serverInfo': {'name': installation.app.key, 'version': installation.version.version},
        }

    @staticmethod
    def _failed(text: str) -> dict[str, Any]:
        return {'content': [{'type': 'text', 'text': text}], 'isError': True}
