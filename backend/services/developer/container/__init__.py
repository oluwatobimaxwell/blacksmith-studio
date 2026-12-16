"""Ephemeral containers: spin one up, ask it something, discard it.

  sandbox.py        AgentSandbox    — the three verbs, over one tree
  engine.py         ContainerEngine — whatever actually runs containers
  docker_engine.py  DockerEngine    — the Docker SDK, dev only
  launcher_engine.py LauncherEngine — asks a service that holds the socket
  ref.py            SandboxRef      — the row it belongs to
  spec.py           ContainerSpec   — what to run, in neutral terms
  handle.py         ContainerHandle — one that exists, and its address
  stats.py          ContainerStats  — what one is using
  system.py         ContainerSystem — the operating system one runs
  branch_state.py   BranchState     — the tree against its branch on GitHub
  tree_snapshot.py  TreeSnapshot    — the tree's files and change, for the studio
  file_save.py      FileSave        — one file a person saved into the tree
  errors.py         ContainerError

Shared on purpose, and deliberately ignorant: nothing here knows what
a ticket, a review or a patch is. Both the reviewer and the
implementer are meant to sit on top of it, which only stays true if it
never learns about either.

`AgentSandbox` is for running an agent and nothing else. Preview
deployments of a user's project will want containers too, and will be
tempting to build on it: they should be built on `ContainerEngine`
beside it instead. A preview is built from the user's repository, is
ready when their app is, has to publish a port, outlives any job, and
is reachable from the internet by people who are not the user. See
`docs/ephemeral-run-sandbox.md`.

Portable on purpose too. Everything a runtime does differently is
behind `ContainerEngine`, and there are exactly three such things:
joining a network, getting the tree inside, and deciding the address a
caller talks to. A Kubernetes engine implements the same four methods,
makes the tree's path mean the same thing inside the container as
out, and returns a Pod IP or a Service name as the endpoint. Nothing above it changes. See
`docs/ephemeral-run-sandbox.md`.
"""

from .branch_state import BranchState
from .docker_engine import DockerEngine
from .launcher_engine import LauncherEngine
from .engine import ContainerEngine
from .errors import AtCapacity, ContainerError, NotYet, RepoAccessRefused, RepoNotReady
from .handle import ContainerHandle
from .ref import SandboxRef
from .sandbox import AgentSandbox
from .spec import ContainerSpec
from .stats import ContainerStats
from .system import ContainerSystem
from .file_save import FileSave
from .tree_snapshot import TreeSnapshot

__all__ = [
    'AgentSandbox',
    'BranchState',
    'ContainerEngine',
    'AtCapacity',
    'ContainerError',
    'NotYet',
    'RepoAccessRefused',
    'RepoNotReady',
    'ContainerHandle',
    'ContainerSpec',
    'ContainerStats',
    'ContainerSystem',
    'FileSave',
    'SandboxRef',
    'TreeSnapshot',
    'DockerEngine',
    'LauncherEngine',
]
