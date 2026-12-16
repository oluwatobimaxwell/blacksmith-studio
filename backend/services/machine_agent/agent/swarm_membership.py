"""`SwarmMembership` — what we ask of this server's place in a swarm, done off the connection, and how it went."""

from __future__ import annotations

import asyncio
import logging

from services.machine_agent.agent.edge_router import EdgeRouter
from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.service_move import ServiceMove
from services.machine_agent.agent.service_move_failed import ServiceMoveFailed
from services.machine_agent.agent.swarm import Swarm
from services.machine_agent.agent.swarm_unreachable import SwarmUnreachable

__all__ = ['SwarmMembership']

logger = logging.getLogger('agent')

MOVE_FAILED = 'The services could not be moved. The runner logs on the main server say why.'


class SwarmMembership:
    """On the main manager: `swarm_ensure`, answered with how to join; `swarm_drain` for a node removed;
    `swarm_roles`, the managers kept at three; `swarm_move`, services moved to another node with their data; and
    `swarm_handover`, everything pinned here moved to the next main. On a node added, `swarm_join`; on the next main,
    `swarm_take_main`, its router started."""

    def __init__(self, swarm: Swarm, outbox: Outbox, router: EdgeRouter, move: ServiceMove | None = None) -> None:
        self._swarm = swarm
        self._outbox = outbox
        self._router = router
        self._move = move or ServiceMove()

    def handle(self, message: dict) -> None:
        asyncio.create_task(self._handled(message))

    async def _handled(self, message: dict) -> None:
        kind = message.get('type')
        try:
            if kind == 'swarm_ensure':
                ready = await asyncio.to_thread(self._swarm.ensure)
                self._outbox.put({'type': 'swarm_ready', 'for': list(message.get('for') or []), 'ok': True, **ready})
            elif kind == 'swarm_join':
                node_id = await asyncio.to_thread(self._swarm.join, str(message.get('address') or ''), str(message.get('token') or ''))
                self._outbox.put({'type': 'swarm_joined', 'ok': True, 'node_id': node_id, 'error': ''})
            elif kind == 'swarm_drain':
                await asyncio.to_thread(self._swarm.drain, str(message.get('node_id') or ''))
            elif kind == 'swarm_roles':
                roles = await asyncio.to_thread(self._swarm.roles, self._ids(message, 'promote'), self._ids(message, 'demote'))
                self._outbox.put({'type': 'swarm_roles_set', 'roles': roles})
            elif kind in ('swarm_move', 'swarm_handover'):
                await self._moved(kind, message)
            elif kind == 'swarm_take_main':
                await asyncio.to_thread(self._router.ensure, True)
        except SwarmUnreachable as unreachable:
            self._outbox.put({'type': 'swarm_joined', 'ok': False, 'node_id': '', 'error': str(unreachable)})
        except Exception:
            logger.exception('Could not do %s.', kind)
            if kind == 'swarm_ensure':
                self._outbox.put({'type': 'swarm_ready', 'for': list(message.get('for') or []), 'ok': False})
            elif kind == 'swarm_join':
                self._outbox.put({'type': 'swarm_joined', 'ok': False, 'node_id': '', 'error': 'This server could not join the swarm. Its runner logs say why.'})

    async def _moved(self, kind: str, message: dict) -> None:
        """Answered either way, with the sentence of what stopped it."""
        to = str(message.get('to') or '')
        answer = {'type': 'swarm_moved' if kind == 'swarm_move' else 'swarm_handed_over', 'id': str(message.get('id') or '')}
        try:
            if kind == 'swarm_move':
                services = self._ids(message, 'services')
            else:
                services = await asyncio.to_thread(lambda: self._move.pinned_to(self._swarm.state()['node_id']))
            await asyncio.to_thread(self._move.move, services, to)
        except ServiceMoveFailed as failed:
            self._outbox.put({**answer, 'ok': False, 'error': str(failed)})
        except Exception:
            logger.exception('Could not do %s.', kind)
            self._outbox.put({**answer, 'ok': False, 'error': MOVE_FAILED})
        else:
            self._outbox.put({**answer, 'ok': True, 'error': ''})

    @staticmethod
    def _ids(message: dict, key: str) -> list[str]:
        return [str(each) for each in message.get(key) or [] if each]
