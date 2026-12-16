import logging

import docker

from services.machine_agent.agent.agent import Agent
from services.machine_agent.agent.config import AgentConfig

#: How long a report's call to Docker may take before it gives up.
REPORTING_TIMEOUT_SECONDS = 20

logging.basicConfig(level=logging.INFO, format='%(message)s')

if __name__ == '__main__':
    # Reports read Docker on a short timeout; terminals and the rest keep the default, as a stream can sit idle.
    Agent(AgentConfig.from_env(), docker.from_env(), reporting_docker=docker.from_env(timeout=REPORTING_TIMEOUT_SECONDS)).run()
