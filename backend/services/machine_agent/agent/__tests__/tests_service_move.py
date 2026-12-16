"""Services of a swarm moved to another node with their data, the managers kept at three, and the main handed over."""

from __future__ import annotations

import asyncio
import json
from unittest import mock

from django.test import SimpleTestCase

from services.machine_agent.agent.outbox import Outbox
from services.machine_agent.agent.service_move import ServiceMove
from services.machine_agent.agent.service_move_failed import ServiceMoveFailed
from services.machine_agent.agent.stack_file import StackFile
from services.machine_agent.agent.swarm import Swarm
from services.machine_agent.agent.swarm_membership import SwarmMembership
from services.machine_agent.agent.__tests__.tests_deploys import _drain


def _spec(node: str = 'n1', volumes: tuple[str, ...] = ('shop_data',), replicas: int = 1) -> str:
    return json.dumps({
        'Mode': {'Replicated': {'Replicas': replicas}},
        'TaskTemplate': {
            'Placement': {'Constraints': [f'node.id == {node}']} if node else {},
            'ContainerSpec': {'Mounts': [{'Type': 'volume', 'Source': each, 'Target': '/data'} for each in volumes]},
        },
    })


class FakeDocker:
    """The `docker` commands asked for, answered as a swarm would."""

    def __init__(self, specs: dict[str, str], failing: str = '') -> None:
        self.specs = specs
        self.failing = failing
        self.commands: list[list[str]] = []

    def __call__(self, args: list[str]) -> str:
        self.commands.append(args)
        if self.failing and self.failing in ' '.join(args):
            raise RuntimeError('failed')
        if args[:2] == ['service', 'inspect']:
            names = args[args.index('{{json .Spec}}') + 1:]
            return '\n'.join(json.dumps({**json.loads(self.specs[name]), 'Name': name}) for name in names)
        if args[:2] == ['service', 'ls']:
            return '\n'.join(self.specs)
        if args[:2] == ['service', 'ps']:
            return 'Complete 2 seconds ago\n'
        if args[:2] == ['service', 'update']:
            to = args[args.index('--constraint-add') + 1].split()[-1]
            self.specs[args[-1]] = _spec(to)
        return ''


class ServiceMoveTests(SimpleTestCase):
    def test_should_stop_it_copy_its_volume_over_and_start_it_on_the_other_node(self) -> None:
        docker = FakeDocker({'shop_db': _spec(replicas=2)})

        ServiceMove(docker, sleep=lambda _: None).move(['shop_db'], 'n2')

        verbs = [' '.join(each[:2]) for each in docker.commands]
        self.assertEqual(verbs, ['service inspect', 'service scale', 'service create', 'service create', 'service ps', 'service ps', 'service rm', 'service update', 'service scale'])
        receiver, sender = docker.commands[2], docker.commands[3]
        self.assertIn('node.id == n2', receiver)
        self.assertIn('type=volume,source=shop_data,target=/data', receiver)
        self.assertIn('node.id == n1', sender)
        self.assertEqual(docker.commands[1][-1], 'shop_db=0')
        self.assertEqual(docker.commands[-1][-1], 'shop_db=2')
        self.assertIn('node.id == n2', json.loads(docker.specs['shop_db'])['TaskTemplate']['Placement']['Constraints'])

    def test_should_start_it_again_where_it_was_when_the_copy_fails(self) -> None:
        docker = FakeDocker({'shop_db': _spec()}, failing='service ps')

        with self.assertRaises(ServiceMoveFailed) as raised:
            ServiceMove(docker, sleep=lambda _: None).move(['shop_db'], 'n2')

        self.assertIn('db could not be moved', str(raised.exception))
        self.assertIn('node.id == n1', json.loads(docker.specs['shop_db'])['TaskTemplate']['Placement']['Constraints'])
        self.assertEqual(docker.commands[-1][-1], 'shop_db=1')

    def test_should_refuse_a_service_pinned_nowhere(self) -> None:
        with self.assertRaises(ServiceMoveFailed):
            ServiceMove(FakeDocker({'shop_web': _spec(node='')})).move(['shop_web'], 'n2')

    def test_should_find_what_is_pinned_to_a_node(self) -> None:
        docker = FakeDocker({'shop_db': _spec('n1'), 'blacksmith-registry': _spec('n1'), 'shop_cache': _spec('n3')})

        self.assertEqual(ServiceMove(docker).pinned_to('n1'), ['shop_db', 'blacksmith-registry'])


class PlacementTests(SimpleTestCase):
    def test_should_pin_a_service_with_data_to_the_node_picked_for_it(self) -> None:
        config = {'services': {name: {'image': 'x', 'volumes': [{'type': 'volume', 'source': name, 'target': '/d'}]} for name in ('db', 'cache')}}

        services = StackFile(config, 'main', {'db': 'n2'}).stack()['services']

        self.assertEqual(services['db']['deploy']['placement']['constraints'], ['node.id == n2'])
        self.assertEqual(services['cache']['deploy']['placement']['constraints'], ['node.id == main'])


class SwarmRolesTests(SimpleTestCase):
    def test_should_set_each_role_asked_and_say_every_node_role(self) -> None:
        nodes = {name: mock.Mock(id=name, attrs={'Spec': {'Role': role, 'Availability': 'active'}}) for name, role in (('n1', 'manager'), ('n2', 'worker'))}
        docker = mock.Mock()
        docker.nodes.get.side_effect = nodes.__getitem__
        docker.nodes.list.return_value = list(nodes.values())

        Swarm(docker, '').roles(['n2'], [])

        nodes['n2'].update.assert_called_once_with({'Role': 'manager', 'Availability': 'active'})


class HandoverTests(SimpleTestCase):
    def test_should_move_everything_pinned_here_to_the_next_main_and_say_so(self) -> None:
        outbox = Outbox()
        swarm = mock.Mock(state=mock.Mock(return_value={'node_id': 'n1'}))
        move = mock.Mock(pinned_to=mock.Mock(return_value=['shop_db', 'blacksmith-registry']))

        async def run() -> None:
            SwarmMembership(swarm, outbox, mock.Mock(), move).handle({'type': 'swarm_handover', 'id': 'i1', 'to': 'n3'})
            await asyncio.sleep(0.05)

        asyncio.run(run())

        move.pinned_to.assert_called_once_with('n1')
        move.move.assert_called_once_with(['shop_db', 'blacksmith-registry'], 'n3')
        self.assertEqual(_drain(outbox), [{'type': 'swarm_handed_over', 'id': 'i1', 'ok': True, 'error': ''}])

    def test_should_say_why_a_move_failed(self) -> None:
        outbox = Outbox()
        move = mock.Mock(move=mock.Mock(side_effect=ServiceMoveFailed('db could not be moved.')))

        async def run() -> None:
            SwarmMembership(mock.Mock(), outbox, mock.Mock(), move).handle({'type': 'swarm_move', 'id': 'p1', 'services': ['shop_db'], 'to': 'n2'})
            await asyncio.sleep(0.05)

        asyncio.run(run())

        self.assertEqual(_drain(outbox), [{'type': 'swarm_moved', 'id': 'p1', 'ok': False, 'error': 'db could not be moved.'}])
