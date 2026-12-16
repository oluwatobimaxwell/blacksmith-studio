"""Reusable agent infrastructure.

Concrete agents build on these classes. Nothing in
this package knows about a specific agent — it's all "given a class that
fills out the contract, run a tool-use loop".
"""

from .agent import BaseAgent
from .context import AgentContext
from .persona import AgentPersona
from .team import Team, TeamMeta
from .tool import Tool

__all__ = ['AgentContext', 'AgentPersona', 'BaseAgent', 'Team', 'TeamMeta', 'Tool']
