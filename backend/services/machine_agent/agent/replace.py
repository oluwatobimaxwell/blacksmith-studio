"""Run by the update helper: `python -m agent.replace <old container id> <image>`."""

import logging
import sys

import docker

from services.machine_agent.agent.container_replacement import ContainerReplacement

logging.basicConfig(level=logging.INFO, format='%(message)s')

if __name__ == '__main__':
    ContainerReplacement(docker.from_env()).run(sys.argv[1], sys.argv[2])
