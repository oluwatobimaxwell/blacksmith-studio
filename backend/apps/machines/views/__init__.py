from .agent import InstallScriptView, MachineJoinView
from .infrastructures import (
    InfrastructureAttachView, InfrastructureDetailView, InfrastructureListView, InfrastructureMainView,
    InfrastructureNodesView,
)
from .machines import (
    MachineCommandView, MachineDetailView, MachineDiskCleanView, MachineDiskSurveyView, MachineDiskView, MachineListView,
    MachineMetricsView, MachineUpdateView,
)

__all__ = [
    'InfrastructureAttachView', 'InfrastructureDetailView', 'InfrastructureListView', 'InfrastructureMainView',
    'InfrastructureNodesView', 'InstallScriptView',
    'MachineCommandView', 'MachineDetailView', 'MachineDiskCleanView', 'MachineDiskSurveyView', 'MachineDiskView', 'MachineJoinView', 'MachineListView', 'MachineMetricsView',
    'MachineUpdateView',
]
