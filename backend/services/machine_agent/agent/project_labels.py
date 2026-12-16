"""The labels Docker puts on what it runs for a project: whose a container, network or service is."""

from __future__ import annotations

__all__ = ['COMPOSE_LABEL', 'STACK_LABEL']

#: A Compose project's, on one node.
COMPOSE_LABEL = 'com.docker.compose.project'
#: A Swarm stack's, across nodes.
STACK_LABEL = 'com.docker.stack.namespace'
