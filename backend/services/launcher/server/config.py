"""Everything the launcher decides, in one place.

The point of this service is that the worker asking for a container
does not get to say what a container is. It names a role and a job;
every other property — which image that role means, what it may
consume, what network it joins — is
decided here and cannot be influenced from outside.

That is the whole security argument. A service that accepted a
container spec would be a socket proxy with extra steps: anything able
to reach it could run anything, as root, on the host. This one can
only produce the one shape of container it was written to produce.
"""
from __future__ import annotations

import os

#: Roles the launcher will start, and the image each one means.
#: Nothing else is startable, whatever a caller asks for.
IMAGES = {
    'agent': os.environ.get(
        'AGENT_SANDBOX_IMAGE', 'blacksmith-experience-claude-code',
    ),
    # The security scanner: OSV-Scanner and Gitleaks, pinned. It runs no
    # agent and holds no credential, like the agent's.
    'scanner': os.environ.get(
        'SECURITY_SCANNER_IMAGE', 'blacksmith-experience-security-scanner',
    ),
    # An outside app's backend: a slim Node runtime with a starter that
    # fetches the app's own server code from Studio and runs it. It holds
    # only its installation's secret.
    'app-server': os.environ.get('APP_SERVER_IMAGE', 'blacksmith-experience-app-server'),
}


class Config:
    """Read once, at import."""

    #: Named after the row the container belongs to. The prefix is
    #: fixed here so a caller cannot choose a name that collides with
    #: something else on the host.
    NAME_PREFIX = 'bsx-'

    #: Where a sandbox's own volume is mounted: the work it keeps when
    #: its container is removed to suspend it.
    WORKSPACE = '/workspace'
    #: The roles that keep work between runs, and so get a volume. A
    #: scan keeps nothing.
    KEEPS_WORK = frozenset({'agent'})

    #: The server's shared toolchains: one volume, mounted read-only into
    #: every sandbox that keeps work, and written only by the installer
    #: this service runs. So ten projects on a server download one JDK.
    TOOLCHAINS_VOLUME = os.environ.get('SANDBOX_TOOLCHAINS_VOLUME', 'blacksmith-toolchains')
    TOOLCHAINS_DIR = '/opt/toolchains'
    #: The only tools the installer puts there, from mise's own installers
    #: (no plugin scripts), since what lands there runs in every sandbox on
    #: the server. A sandbox installs anything else into its own volume.
    SHARED_TOOLS = frozenset({'java', 'node', 'python', 'go', 'gradle', 'maven'})
    #: One install, of a JDK on a slow link at worst.
    INSTALL_TIMEOUT_SECONDS = 30 * 60

    #: Marks a container as ours. The sweeper matches on it, and
    #: anything without it is not this service's business.
    OWNER_LABEL = 'blacksmith.sandbox'
    OWNER_VALUE = 'agent-run'
    #: What an outside app's backend is marked with instead: started here
    #: too, but owned by its app's installation rather than a sandbox
    #: row, so what sweeps and counts sandboxes never sees it.
    APP_OWNER_VALUE = 'app-server'
    #: The roles whose containers are apps' backends.
    APP_ROLES = frozenset({'app-server'})
    #: Which row a container or volume belongs to.
    ID_LABEL = 'blacksmith.sandbox.id'
    #: The role a container was started as, so a newer image for it is known.
    ROLE_LABEL = 'blacksmith.sandbox.role'
    #: Marks the never-started container a volume is archived or restored
    #: through, with its row. Not the owner label: it is no sandbox, and
    #: the reconciler must not take it for one.
    IO_LABEL = 'blacksmith.sandbox.io'

    #: The part sizes an archive may be asked to go up in, each held in
    #: memory while it is sent. The bucket wants at least 5 MiB but the last.
    PART_BYTES_RANGE = range(5 * 1024 * 1024, 128 * 1024 * 1024 + 1)
    #: How long one part, or a whole download, may take to move.
    TRANSFER_TIMEOUT_SECONDS = 600

    #: What a sandbox may consume. Fixed rather than requested,
    #: because a caller that could ask for more could exhaust the node
    #: for everything else on it. Two and four: an agent that installs
    #: the repository's dependencies and runs its tests needs the room
    #: that one waiting on its model did not.
    CPUS = float(os.environ.get('SANDBOX_CPUS', '2'))
    MEMORY_MB = int(os.environ.get('SANDBOX_MEMORY_MB', '4096'))
    #: Enough for a test runner's workers and a dev server; a fork bomb
    #: hits it long before it starves the node.
    PIDS_LIMIT = int(os.environ.get('SANDBOX_PIDS_LIMIT', '1024'))
    #: An app's backend runs all the time, one per installation, so it
    #: gets a small share: it serves requests, it builds nothing.
    APP_SERVER_CPUS = float(os.environ.get('APP_SERVER_CPUS', '0.5'))
    APP_SERVER_MEMORY_MB = int(os.environ.get('APP_SERVER_MEMORY_MB', '512'))
    APP_SERVER_PIDS_LIMIT = int(os.environ.get('APP_SERVER_PIDS_LIMIT', '128'))
    #: Where an app's backend reaches Studio, for its code and its storage.
    APP_SERVER_STUDIO_URL = os.environ.get('APP_SERVER_STUDIO_URL', 'http://backend:8000')
    #: A cap on the container's writable layer, such as `20G`. Empty by
    #: default: Docker honours `size` only on overlay2 over xfs mounted
    #: with `pquota` (or devicemapper, btrfs, zfs), and on any other node
    #: it refuses to start the container at all. Set it where the node's
    #: storage is known to support it.
    DISK_SIZE = os.environ.get('SANDBOX_DISK_SIZE', '').strip()

    #: The one way off the sandbox network, and what is reached on it
    #: directly (the git gate). Nothing of the host's is mounted in: a
    #: sandbox clones through the gate.
    EGRESS_PROXY = os.environ.get('SANDBOX_EGRESS_PROXY', '')
    NO_PROXY = os.environ.get('SANDBOX_NO_PROXY', '')
    #: The proxy an app's own backend reaches outside through, which lets it reach only the hosts its manifest
    #: lists. Empty: an app's backend reaches nothing outside.
    APP_EGRESS_PROXY = os.environ.get('APP_EGRESS_PROXY', '')

    #: The network a sandbox joins, which has to be one its caller can
    #: resolve names on.
    NETWORK = os.environ.get('AGENT_SANDBOX_NETWORK', '')

    #: The network an app's backend joins: its own, which Studio's backend
    #: and the apps' egress proxy join and no sandbox does, so nothing an
    #: agent runs can call one. Empty: no app backend is started, never one on the sandboxes'.
    APP_SERVER_NETWORK = os.environ.get('APP_SERVER_NETWORK', '')

    #: Who may ask. Without it anything that can reach this service
    #: can start containers, which is the thing being prevented.
    AUTH_TOKEN_VAR = 'LAUNCHER_TOKEN'

    #: A login for the registry the sandbox image lives in. The daemon
    #: this service talks to has none of its own: Swarm's pulls carry
    #: the deploy's login with each service and keep it there, so a
    #: private image pulled from here goes anonymously and is refused.
    #: For GHCR, a GitHub user and a token with `read:packages`.
    REGISTRY_USERNAME_VAR = 'REGISTRY_USERNAME'
    REGISTRY_PASSWORD_VAR = 'REGISTRY_PASSWORD'

    PORT = int(os.environ.get('LAUNCHER_PORT', '8770'))
    LOG_LEVEL = 'INFO'
    #: Room for the signed part URLs of an archive of a few tens of GB.
    MAX_REQUEST_BYTES = 2 * 1024 * 1024
    EXEC_TIMEOUT_SECONDS = 600

    def __init__(self) -> None:
        self.port = self.PORT
        self.log_level = self.LOG_LEVEL
        self.auth_token = os.environ.get(self.AUTH_TOKEN_VAR, '').strip()
        self.registry_username = os.environ.get(self.REGISTRY_USERNAME_VAR, '').strip()
        self.registry_password = os.environ.get(self.REGISTRY_PASSWORD_VAR, '').strip()

    def image_for(self, role: str) -> str:
        """The image a role means, or nothing.

        A lookup rather than a passthrough: an unknown role is
        refused, so `image` is never a string a caller supplied.
        """
        return IMAGES.get(role, '')

    @staticmethod
    def image_of_repository(reference: str) -> str:
        """The current image of the role whose image shares `reference`'s repository, or nothing."""
        repository = Config._repository(reference)
        return next((image for image in IMAGES.values() if repository and Config._repository(image) == repository), '')

    @staticmethod
    def _repository(reference: str) -> str:
        name = reference.split('@', 1)[0]
        head, _, tail = name.rpartition(':')
        # A colon in the last path part is a tag; one before a slash is a registry's port.
        return head if head and '/' not in tail else name

    def registry_auth(self) -> dict[str, str] | None:
        """The login to pull with, or nothing to pull anonymously.

        Both halves or neither: a user with no token is not a login.
        """
        if not (self.registry_username and self.registry_password):
            return None
        return {
            'username': self.registry_username,
            'password': self.registry_password,
        }

    def name_for(self, ref: str) -> str:
        return f'{self.NAME_PREFIX}{ref}'

    def labels_for(self, ref: str, role: str = 'agent') -> dict[str, str]:
        """What marks a container or volume as a row's: a sandbox's, or an
        app backend's."""
        owner = self.APP_OWNER_VALUE if role in self.APP_ROLES else self.OWNER_VALUE
        return {self.OWNER_LABEL: owner, self.ID_LABEL: ref}

    def owns(self, labels: dict | None) -> bool:
        """Whether something carrying `labels` is ours to reach or remove."""
        return (labels or {}).get(self.OWNER_LABEL) in (self.OWNER_VALUE, self.APP_OWNER_VALUE)

    def volume_for(self, ref: str) -> str:
        """The volume a row's sandbox works on. Derived like its name,
        so a caller cannot reach a volume that is not a sandbox's."""
        return f'{self.name_for(ref)[:58]}-work'

    def env_for(self, role: str = 'agent') -> dict[str, str]:
        # No credential: the agent may run anything, so a sandbox holds
        # nothing worth printing. It reaches the model through the model
        # gate, which holds the key.
        #
        # Tells the sidecar it holds one project's tree and nothing else:
        # its agent gets the code graph, and a writing run the whole shell.
        #
        # An app's backend is told where Studio is, and the proxy its app reaches outside through.
        env = (
            {'STUDIO_URL': self.APP_SERVER_STUDIO_URL, 'PORT': '8766', 'APP_EGRESS_PROXY': self.APP_EGRESS_PROXY}
            if role == 'app-server'
            else {'SANDBOXED': '1', 'MISE_SHARED_INSTALL_DIRS': f'{self.TOOLCHAINS_DIR}/installs'}
        )
        if self.EGRESS_PROXY:
            # Both spellings, because tools disagree on which they read.
            for name in ('HTTPS_PROXY', 'HTTP_PROXY'):
                env[name] = env[name.lower()] = self.EGRESS_PROXY
            if self.NO_PROXY:
                env['NO_PROXY'] = env['no_proxy'] = self.NO_PROXY
        return env


config = Config()
