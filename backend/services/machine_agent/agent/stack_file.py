"""`StackFile` — a project's Compose file, as Docker Compose reads it, made into one Swarm deploys across nodes."""

from __future__ import annotations

__all__ = ['StackFile']

#: What a stack file takes of a service; Swarm ignores the rest, so it is left out and named in the log.
SERVICE_KEYS = frozenset({
    'cap_add', 'cap_drop', 'command', 'configs', 'deploy', 'dns', 'dns_search', 'domainname', 'entrypoint',
    'environment', 'expose', 'extra_hosts', 'healthcheck', 'hostname', 'image', 'init', 'labels', 'logging',
    'networks', 'ports', 'read_only', 'secrets', 'stop_grace_period', 'stop_signal', 'stdin_open', 'sysctls',
    'tmpfs', 'tty', 'ulimits', 'user', 'volumes', 'working_dir',
})
#: Dropped without a word: Compose's own, already done (`build`), or taken in by `environment` (`env_file`).
QUIET_KEYS = frozenset({'build', 'env_file', 'pull_policy'})
#: What Swarm cannot run at all.
REFUSED_KEYS = ('network_mode', 'privileged', 'devices')
PORT_KEYS = ('target', 'published', 'protocol', 'mode')
HEALTHCHECK_KEYS = ('test', 'interval', 'timeout', 'retries', 'start_period', 'disable')
NETWORK_KEYS = ('name', 'external', 'driver_opts', 'labels', 'ipam', 'internal')
VOLUME_KEYS = ('name', 'external', 'driver', 'driver_opts', 'labels')
#: The router's labels, read by Swarm from the service rather than its containers, and its provider renamed.
ROUTER_LABEL = 'traefik.'
NETWORK_LABEL = ('traefik.docker.network', 'traefik.swarm.network')


class StackFile:
    """Pure: given `docker compose config --format json` of the project with our files over it, where each service it
    builds already names its image in the registry."""

    def __init__(self, config: dict, node_id: str, placements: dict[str, str] | None = None) -> None:
        self._config = config
        #: The main manager, where the code is: a service with a volume or a bind mount runs there, unless
        #: `placements` names another node for it.
        self._node_id = node_id
        self._placements = placements or {}

    def problem(self) -> str:
        """What stops it running as a stack, in a sentence naming the service, or nothing."""
        for name, service in self._services().items():
            for key in REFUSED_KEYS:
                if service.get(key):
                    return (
                        f'{name} sets {key}, which Swarm cannot run across servers. Take it out, or deploy to an '
                        'infrastructure of one server.'
                    )
        return ''

    def ignored(self) -> list[str]:
        """`service: key, key` for each service with keys left out."""
        found = []
        for name, service in self._services().items():
            keys = sorted(key for key in service if key not in SERVICE_KEYS and key not in QUIET_KEYS)
            if keys:
                found.append(f"{name}: {', '.join(keys)}")
        return found

    def stack(self) -> dict:
        return {
            'version': '3.9',
            'services': {name: self._service(name, service) for name, service in self._services().items()},
            'networks': {name: self._network(spec or {}) for name, spec in (self._config.get('networks') or {}).items()},
            'volumes': {name: self._kept(spec or {}, VOLUME_KEYS) for name, spec in (self._config.get('volumes') or {}).items()},
            **{key: self._config[key] for key in ('secrets', 'configs') if self._config.get(key)},
        }

    def _services(self) -> dict[str, dict]:
        return {name: spec for name, spec in (self._config.get('services') or {}).items() if isinstance(spec, dict)}

    def _service(self, name: str, service: dict) -> dict:
        # Compose writes a key it has no value for as null, which a stack file refuses.
        kept = {key: value for key, value in service.items() if key in SERVICE_KEYS and value is not None}
        labels = dict(kept.pop('labels', None) or {})
        routed = {self._router_label(key): value for key, value in labels.items() if key.startswith(ROUTER_LABEL)}
        own = {key: value for key, value in labels.items() if not key.startswith(ROUTER_LABEL)}
        deploy = self._deploy(kept.get('deploy') or {})
        if routed:
            deploy['labels'] = {**(deploy.get('labels') or {}), **routed}
        if any(isinstance(each, dict) and each.get('type') in ('volume', 'bind') for each in service.get('volumes') or []):
            placement = dict(deploy.get('placement') or {})
            node_id = self._placements.get(name) or self._node_id
            placement['constraints'] = [*(placement.get('constraints') or []), f'node.id == {node_id}']
            deploy['placement'] = placement
        return {
            **kept,
            **({'labels': own} if own else {}),
            **({'deploy': deploy} if deploy else {}),
            **({'environment': {key: value for key, value in kept['environment'].items() if value is not None}} if kept.get('environment') else {}),
            **({'ports': [self._port(each) for each in kept['ports']]} if kept.get('ports') else {}),
            **({'volumes': [self._volume(each) for each in kept['volumes']]} if kept.get('volumes') else {}),
            **({'healthcheck': self._kept(kept['healthcheck'], HEALTHCHECK_KEYS)} if kept.get('healthcheck') else {}),
            **({'networks': self._service_networks(kept['networks'])} if kept.get('networks') else {}),
        }

    @staticmethod
    def _deploy(deploy: dict) -> dict:
        """As a stack file takes it: Compose gives CPUs as a number, Swarm reads them as text."""
        resources = {
            kind: {**limits, **({'cpus': str(limits['cpus'])} if 'cpus' in limits else {})}
            for kind, limits in (deploy.get('resources') or {}).items() if isinstance(limits, dict) and limits
        }
        kept = {key: value for key, value in deploy.items() if key != 'resources' and value not in ({}, None)}
        return {**kept, **({'resources': resources} if resources else {})}

    @staticmethod
    def _router_label(key: str) -> str:
        return NETWORK_LABEL[1] if key == NETWORK_LABEL[0] else key

    @classmethod
    def _port(cls, port: object) -> object:
        if not isinstance(port, dict):
            return port
        kept = cls._kept(port, PORT_KEYS)
        if str(kept.get('published') or '').isdigit():
            kept['published'] = int(kept['published'])
        return kept

    @staticmethod
    def _volume(volume: object) -> object:
        if not isinstance(volume, dict):
            return volume
        kept = {key: volume[key] for key in ('type', 'source', 'target', 'read_only') if key in volume}
        for kind, keys in (('bind', ('propagation',)), ('volume', ('nocopy',)), ('tmpfs', ('size',))):
            options = {key: value for key, value in (volume.get(kind) or {}).items() if key in keys}
            if options:
                kept[kind] = options
        return kept

    @staticmethod
    def _service_networks(networks: object) -> object:
        if not isinstance(networks, dict):
            return networks
        return {name: ({'aliases': spec['aliases']} if isinstance(spec, dict) and spec.get('aliases') else None) for name, spec in networks.items()}

    @classmethod
    def _network(cls, spec: dict) -> dict:
        """Its own, an overlay across the nodes, encrypted, and open to the router; one made elsewhere, as it is."""
        kept = cls._kept(spec, NETWORK_KEYS)
        if kept.get('external'):
            return kept
        return {**kept, 'driver': 'overlay', 'attachable': True, 'driver_opts': {**(kept.get('driver_opts') or {}), 'encrypted': ''}}

    @staticmethod
    def _kept(spec: dict, keys: tuple[str, ...]) -> dict:
        return {key: spec[key] for key in keys if key in spec}
