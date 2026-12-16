from celery import shared_task

__all__ = ['redeploy_branch', 'settle_server_commands', 'sweep_deployments']


@shared_task(name='deployments.sweep')
def sweep_deployments() -> int:
    """Failed, the deploys whose server stopped saying how they went."""
    from apps.deployments.services import DeploymentSweep

    return DeploymentSweep.sweep()


@shared_task(name='deployments.settle_server_commands')
def settle_server_commands() -> None:
    """Expired, the commands nobody answered in time; failed, those whose server never said how they ended."""
    from apps.deployments.services import ServerCommands

    ServerCommands.settle({})


@shared_task(name='deployments.redeploy_branch')
def redeploy_branch(repo_full_name: str, branch: str) -> None:
    """A push to a branch on the feature environment: deployed again, out of the webhook's reply, as reading its
    commit takes a call to GitHub."""
    from apps.deployments.services import FeatureEnvironments

    FeatureEnvironments.on_push(repo_full_name, branch)
