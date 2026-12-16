"""`ToolRegistry` — every studio tool, found by loading the capability folders; each concrete `StudioTool` adds itself
when its module loads. A capability folder's `__init__` says what its tools need by default (`NEEDS`)."""

from __future__ import annotations

import importlib
import pkgutil
from typing import TYPE_CHECKING

from studio.agent.tools.base.capability import Capability
from studio.agent.tools.base.need import Need, Needs
from studio.agent.tools.base.surface import Surface

if TYPE_CHECKING:
    from studio.agent.tools.base.studio_tool import StudioTool

__all__ = ['ToolRegistry']

_PACKAGE = 'studio.agent.tools'


class ToolRegistry:
    _tools: dict[str, type[StudioTool]] = {}
    _loaded = False

    @classmethod
    def add(cls, tool_cls: type[StudioTool]) -> None:
        taken = cls._tools.get(tool_cls.name)
        if taken is not None and taken is not tool_cls:
            raise TypeError(f'Two studio tools are named {tool_cls.name!r}: {taken.__qualname__} and {tool_cls.__qualname__}.')
        cls._tools[tool_cls.name] = tool_cls

    @classmethod
    def capability_of(cls, module: str) -> Capability | None:
        """The capability a tool module belongs to: the folder under `studio.agent.tools` it sits in."""
        parts = module.split('.')
        if parts[:3] != _PACKAGE.split('.') or len(parts) < 5 or '__tests__' in parts:
            return None
        try:
            return Capability(parts[3])
        except ValueError:
            return None

    @classmethod
    def load(cls) -> None:
        """Every capability folder's modules, so each tool has added itself."""
        if cls._loaded:
            return
        for capability in Capability:
            name = f'{_PACKAGE}.{capability.value}'
            try:
                package = importlib.import_module(name)
            except ModuleNotFoundError as exc:
                if exc.name == name:
                    continue
                raise
            for module in pkgutil.walk_packages(package.__path__, f'{name}.'):
                if '__tests__' not in module.name.split('.'):
                    importlib.import_module(module.name)
        cls._loaded = True

    @classmethod
    def tools(cls, capabilities: list[Capability], surface: Surface) -> list[type[StudioTool]]:
        """The tools of these capabilities offered on this surface, in capability order."""
        cls.load()
        return [
            tool_cls
            for capability in capabilities
            for tool_cls in cls._tools.values()
            if tool_cls.capability == capability and surface in tool_cls.surfaces and tool_cls.offered()
        ]

    @staticmethod
    def needs_of(capability: Capability | None) -> tuple[Need, ...]:
        """What a capability's tools need unless a tool says otherwise: its folder's `NEEDS`; a project, for a tool
        outside the capability folders."""
        if capability is None:
            return (Needs.PROJECT,)
        return importlib.import_module(f'{_PACKAGE}.{capability.value}').NEEDS

    @classmethod
    def named(cls, name: str) -> type[StudioTool] | None:
        cls.load()
        return cls._tools.get(name)
