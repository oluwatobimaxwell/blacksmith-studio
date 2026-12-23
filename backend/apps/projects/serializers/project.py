from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.scaffolds.serializers.framework_field import FrameworkField
from apps.organizations.enums import EnrollmentStatus
from apps.organizations.models import Enrollment, Organization
from utils.capabilities import Capabilities

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    ProjectStatus,
    QaPerformer,
    SetupPath,
    SetupStatus,
    SetupStep,
    Specialization,
)
from apps.projects.project_extras import ProjectExtras
from apps.projects.services.next_step import NextStep
from apps.projects.services.project_next_step import ProjectNextStep
from apps.projects.services.tech_stack import ProjectTechStack
from apps.projects.serializers.project_membership import HeldDisciplineField
from apps.projects.serializers.project_template import ProjectTemplateSerializer
from apps.projects.serializers.tech_item import TechItemSerializer


def _caller_membership(project: Project, context: dict) -> ProjectMembership | None:
    """Resolve the caller's active membership on `project` from the
    prefetched `memberships` list — one query per list serialization
    regardless of how many projects the response holds."""
    request = context.get('request') if context else None
    user = getattr(request, 'user', None)
    if user is None or not user.is_authenticated:
        return None
    return next(
        (
            m for m in project.memberships.all()
            if m.user_id == user.pk and m.removed_at is None
        ),
        None,
    )


class MyMembershipSerializer(serializers.ModelSerializer):
    """The caller's active `ProjectMembership` shape, inlined on
    `ProjectSerializer.my_membership`. `is_owner` is derived from the
    membership + its project — the FE routes owner-only ceremonies
    off this flag.

    Binds via `source='*'` on the parent serializer, so DRF hands us
    the whole `Project` in `get_attribute` and we return the caller's
    membership (or `None`) from there — no `SerializerMethodField`
    wrapper needed."""

    is_owner = serializers.SerializerMethodField()
    discipline = HeldDisciplineField()

    class Meta:
        model = ProjectMembership
        fields = [
            'id',
            'archetype',
            'specialization',
            'discipline',
            'level',
            'onboarding_completed_at',
            'is_owner',
        ]
        read_only_fields = fields

    def get_attribute(self, instance: Project):
        return _caller_membership(instance, self.context)

    @extend_schema_field(serializers.BooleanField())
    def get_is_owner(self, obj: ProjectMembership) -> bool:
        return obj.user_id == obj.project.user_id


#: Starter-code answers the view acts on; none of them is a column.
SCAFFOLD_REQUEST_FIELDS = (
    'scaffold_project_type', 'scaffold_backend_framework', 'scaffold_frontend_framework',
)


class ProjectSerializer(serializers.ModelSerializer):
    """The project resource.

    At create time the user supplies: name, setup_path, and (for Path B)
    selected_repo_id. Archetype and specialization are optional — they
    default to the account's own training identity via
    `ProjectIdentityService`, which is where they are answered now.
    Passing them explicitly still wins, so integrations and the
    join/invite flows keep working. The post-creation setup ceremony
    writes the rest — `setup_step`, `setup_status`, `repo_full_name`,
    `github_installation_id`. Lifecycle (`status`) and onboarding completion
    (`setup_status`) are independent and both transition through PATCH.
    """

    # Not required on the wire: the account answers these once, and a
    # project takes a copy at creation.
    archetype = serializers.ChoiceField(
        choices=Archetype.choices, required=False,
    )
    specialization = serializers.ChoiceField(
        choices=Specialization.choices, required=False,
    )

    # Write-only, and not a model field: it asks for work rather than
    # setting a property. An empty repository is the one start that
    # used to get nothing written into it — a road map writes a
    # working Django and React project, and choosing your own
    # direction meant choosing an empty folder. Answering this asks
    # the CLI for the same starter code, in the shape they picked.
    scaffold_project_type = serializers.CharField(
        required=False, allow_blank=True, write_only=True, default='',
    )

    # The other half of that answer: what the API gets written in.
    # Write-only for the same reason, and blank for a shape with no
    # backend or a caller happy with the CLI's own default.
    scaffold_backend_framework = FrameworkField('backend', write_only=True, default='')

    # And what the screens get written in: `react` or `vue`. Write-only
    # the same way; blank takes React.
    scaffold_frontend_framework = FrameworkField('frontend', write_only=True, default='')

    # Whether we write this project's first commit. `is_from_blueprint`
    # used to stand in for it, which was the same answer only while a
    # road map was the only thing that wrote starter code — so an
    # empty repository somebody asked us to fill watched a spinner
    # while the CLI printed into a console nobody had subscribed to.
    has_scaffold = serializers.SerializerMethodField()

    # Both halves of the mode question, declared rather than left to
    # `ModelSerializer`, which would build bare `ReadOnlyField`s off
    # the properties and publish them to the client as untyped values.
    # The whole point of them is that a caller can ask a yes/no
    # question without knowing the enum.
    #
    # Both, not one and its negation: they are complements only while
    # there are two modes, and a client that derived the teaching gate
    # from `!is_professional` would apply it to a third mode the day
    # one exists. Each surface says which it meant.
    is_apprenticeship = serializers.BooleanField(read_only=True)
    is_professional = serializers.BooleanField(read_only=True)
    is_blueprint_project = serializers.BooleanField(read_only=True)
    #: Its tickets move through Flow's stages, not sprints: set to it, on an instance with Flow switched on.
    is_flow = serializers.SerializerMethodField()
    # The composed question, so the endpoint, the settings form and
    # the task page cannot each compose the two conditions behind it
    # differently. `ai_teammates_enabled` below is the raw switch the
    # form writes; this is what every reader asks.
    allows_ai_teammates = serializers.BooleanField(read_only=True)

    # Nested read-only so the Settings view can show "Forked from X"
    # without an extra round-trip. Null on Path B and on legacy
    # projects forked before the FK existed. Uses a method field so
    # drf-spectacular emits a properly nullable schema for the FE.
    template = serializers.SerializerMethodField()

    # `organization` is the project's home workspace — personal org by
    # default, or any team org the user is enrolled in. Writeable as a
    # bare UUID so the FE can move a project between workspaces with a
    # single PATCH.
    organization = serializers.PrimaryKeyRelatedField(
        queryset=Organization.objects.all(),
        required=False,
    )

    # The caller's own membership row — the FE's routing gate reads
    # `onboarding_completed_at` off this to decide whether to send an
    # assigned member through the join ceremony. `source='*'` hands
    # the whole Project instance to the nested serializer so its
    # `get_attribute` can resolve the caller's row from context.
    can_manage = serializers.SerializerMethodField()
    can_manage_sprints = serializers.SerializerMethodField()
    can_manage_members = serializers.SerializerMethodField()
    my_membership = MyMembershipSerializer(
        read_only=True, allow_null=True, source='*',
    )

    @staticmethod
    def get_is_flow(obj: Project) -> bool:
        from apps.sprints.flow.services import FlowMode

        return FlowMode.applies(obj)

    def get_can_manage(self, obj) -> bool:
        """Whether the caller can manage this project — the owner, or
        an org owner/admin. The FE gates the roster controls off this
        instead of guessing from ownership."""
        return self._allows(self.context.get('request'), 'can_manage_project', obj)

    def get_can_manage_sprints(self, obj) -> bool:
        """Whether the caller may plan and change this project's sprints;
        the FE shows the Sprint Studio's controls off this."""
        return self._allows(self.context.get('request'), 'can_manage_sprints', obj)

    def get_can_manage_members(self, obj) -> bool:
        """Whether the caller may add and remove the people on this
        project; never in a personal workspace. The FE shows the
        project's workspace and member settings off this."""
        return self._allows(self.context.get('request'), 'can_manage_project_members', obj)

    @staticmethod
    def _allows(request, slug: str, project) -> bool:
        if request is None or not getattr(request.user, 'is_authenticated', False):
            return False
        return Capabilities.for_user(request.user).allows(slug, project=project)

    # The caller's own training identity on this project — their
    # membership archetype/focus when set, else the project defaults.
    # Personalized surfaces (project home, cards) read these instead of
    # `archetype`/`specialization`, which keep meaning "the project's
    # own" (shown in join/invite pickers).
    effective_archetype = serializers.SerializerMethodField()
    effective_specialization = serializers.SerializerMethodField()
    # What it is built with, for the cards and the info panel.
    tech_stack = serializers.SerializerMethodField()
    # The one thing the caller should do next here. Every surface that
    # used to guess the stage from `setup_status` reads this instead.
    next_step = serializers.SerializerMethodField()

    @extend_schema_field(serializers.ChoiceField(choices=NextStep.choices))
    def get_next_step(self, obj: Project) -> str:
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user is not None and not user.is_authenticated:
            user = None
        return ProjectNextStep().for_user(
            obj, user, membership=_caller_membership(obj, self.context),
        ).value

    @extend_schema_field(ProjectTemplateSerializer(allow_null=True))
    def get_template(self, obj: Project) -> dict | None:
        if obj.template is None:
            return None
        return ProjectTemplateSerializer(obj.template).data

    @extend_schema_field(TechItemSerializer(many=True))
    def get_tech_stack(self, obj: Project) -> list[dict]:
        return ProjectTechStack.for_project(obj)

    @extend_schema_field(serializers.CharField())
    def get_effective_archetype(self, obj: Project) -> str:
        membership = _caller_membership(obj, self.context)
        if membership and membership.archetype:
            return membership.archetype
        return obj.archetype

    @extend_schema_field(serializers.CharField())
    def get_effective_specialization(self, obj: Project) -> str:
        membership = _caller_membership(obj, self.context)
        if membership and membership.specialization:
            return membership.specialization
        return obj.specialization

    def get_fields(self) -> dict:
        return {**super().get_fields(), **ProjectExtras.fields()}

    class Meta:
        model = Project
        fields = [
            'id',
            'name',
            'code',
            'description',
            'archetype',
            'specialization',
            'setup_path',
            'organization',
            'status',
            'setup_status',
            'setup_step',
            'setup_verified_at',
            'selected_repo_id',
            'repo_full_name',
            'scaffold_project_type',
            'scaffold_backend_framework',
            'scaffold_frontend_framework',
            'github_installation_id',
            'template',
            # Read-only: how a project came to exist is a fact about
            # its creation, not a setting. The frontend reads it to
            # know whether a route owns what comes next.
            'is_from_blueprint',
            'is_blueprint_project',
            'has_scaffold',
            'tech_stack',
            'next_step',
            'level',
            'intro_completed_at',
            'planning_dispatched_at',
            'can_manage',
            'can_manage_sprints',
            'can_manage_members',
            'my_membership',
            # Writable, and left to `ModelSerializer` to build — the
            # model field already carries the choices and the default.
            # Changing it is project management, so it rides the same
            # `can_manage_project` gate as rename and repo.
            'mode',
            # Writable for the same reason and behind the same gate as
            # `mode`. Only meaningful alongside `is_professional`, and
            # the settings form is what enforces that rather than the
            # serializer — the stored answers survive a round trip
            # through apprenticeship and back.
            'ai_teammates_enabled',
            # Same gate. Who performs QA is stored now and honoured for
            # the owner; the AI half is refused until it exists.
            'qa_enabled',
            'qa_performed_by',
            # Same gate: a design review stage on the tickets that need one.
            'design_review_enabled',
            'test_environment_url',
            # The questions the surfaces actually ask, answered by the
            # model rather than by each of them comparing `mode` to a
            # string. The day a third mode arrives, a client testing
            # `mode !== 'professional'` starts claiming it is one.
            'is_apprenticeship',
            'is_professional',
            'allows_ai_teammates',
            'is_flow',
            'effective_archetype',
            'effective_specialization',
            'created_at',
            'updated_at',
        ]
        read_only_fields = [
            'id',
            'is_apprenticeship',
            'is_professional',
            'allows_ai_teammates',
            'is_flow',
            'is_from_blueprint',
            'is_blueprint_project',
            'has_scaffold',
            'tech_stack',
            'next_step',
            'setup_verified_at',
            'github_installation_id',
            'template',
            'level',
            'intro_completed_at',
            'planning_dispatched_at',
            'effective_archetype',
            'effective_specialization',
            'created_at',
            'updated_at',
        ]

    def get_has_scaffold(self, obj: Project) -> bool:
        """Asked of `ScaffoldRunner`, which owns what a scaffold is —
        a second copy of the predicate here would be a panel with its
        own opinion about whose first commit this is."""
        from apps.scaffolds.services import ScaffoldRunner

        return ScaffoldRunner.writes_first_commit(obj)

    def validate_name(self, value: str) -> str:
        return value.strip()

    def validate_scaffold_project_type(self, value: str) -> str:
        """Checked against the CLI's own list, which lives in
        `ScaffoldSpec` — a second copy here would be one more place to
        update when the CLI grows a shape."""
        from apps.scaffolds.services import ScaffoldSpec

        if value and value not in ScaffoldSpec.PROJECT_TYPES:
            raise serializers.ValidationError(
                'Choose fullstack, backend or frontend.',
            )
        return value

    def create(self, validated_data):
        """`scaffold_project_type` is a request, not a column. The view
        acts on it after the project exists, because there is nothing
        to attach a scaffold to until then."""
        return super().create(self._without_scaffold_request(validated_data))

    def update(self, instance, validated_data):
        return super().update(instance, self._without_scaffold_request(validated_data))

    @staticmethod
    def _without_scaffold_request(validated_data: dict) -> dict:
        return {
            key: value for key, value in validated_data.items()
            if key not in SCAFFOLD_REQUEST_FIELDS
        }

    def validate_repo_full_name(self, value: str) -> str:
        from apps.github.services import RepoName
        return RepoName.normalize_for_serializer(value)

    def get_unique_together_validators(self):
        """None — `validate()` owns the repo/workspace rule instead.

        DRF builds a `UniqueTogetherValidator` from
        `unique_project_repo_per_organization`, and that validator
        makes every field it covers required on the wire. The create
        wizard does not send a workspace: the view falls back to the
        caller's personal one. So the generated validator rejected
        every ordinary create with "organization: This field is
        required" — a field the client is not supposed to need.

        `_guard_repo_not_taken_in_workspace` checks the same rule
        against the workspace the row will actually land in, which is
        the one thing the generated validator could not do.
        """
        return []

    def _guard_repo_not_taken_in_workspace(self, attrs: dict) -> None:
        """One project per repo per workspace, said before the database
        says it.

        `unique_project_repo_per_organization` enforces this, but
        nothing checked it first: picking a repo that already had a
        project reached the INSERT and came back a 500, which the
        wizard could only render as "something went wrong, try again"
        — advice that was never going to work however many times the
        reader took it.

        DRF cannot generate this validator itself. The constraint is
        conditional, and the workspace is often not on the payload at
        all — the view falls back to the caller's personal one — so
        there is no unique-together for it to infer.
        """
        repo = attrs.get('repo_full_name')
        if not repo:
            return
        organization = self._target_organization(attrs)
        if organization is None:
            return
        clash = Project.objects.filter(
            organization=organization, repo_full_name=repo,
        )
        if self.instance is not None:
            clash = clash.exclude(pk=self.instance.pk)
        existing = clash.first()
        if existing is None:
            return
        raise serializers.ValidationError({
            'repo_full_name': (
                f'{repo} already has a project in this workspace — '
                f'"{existing.name}". Open that one, pick a different '
                f'repository, or start this project in another '
                f'workspace.'
            ),
        })

    def _target_organization(self, attrs: dict):
        """The workspace this project will land in.

        Mirrors `ProjectViewSet.perform_create`: an explicit one wins,
        otherwise the caller's personal workspace. Resolved here as
        well because the constraint is scoped to it, and a guard that
        read a different workspace than the insert would either miss
        the clash or invent one.
        """
        organization = attrs.get('organization')
        if organization is not None:
            return organization
        if self.instance is not None:
            return self.instance.organization
        user = getattr(self.context.get('request'), 'user', None)
        if user is None:
            return None
        from apps.organizations.services import DefaultOrganizationService

        return DefaultOrganizationService.require_for(user)

    def validate_qa_performed_by(self, value: str) -> str:
        """The AI half of QA is planned, not built; storing it would
        promise tests nobody runs."""
        if value == QaPerformer.AI:
            raise serializers.ValidationError('AI teammates cannot run QA yet. The task owner does for now.')
        return value

    def validate_status(self, value: str) -> str:
        if self.instance is None:
            return value
        current = self.instance.status
        valid = {
            ProjectStatus.ACTIVE: {ProjectStatus.ACTIVE, ProjectStatus.ARCHIVED},
            ProjectStatus.ARCHIVED: {ProjectStatus.ARCHIVED},
        }
        if value not in valid[current]:
            raise serializers.ValidationError(
                f"Cannot transition status from '{current}' to '{value}'."
            )
        return value

    def validate_setup_status(self, value: str) -> str:
        if self.instance is None:
            return value
        current = self.instance.setup_status
        valid = {
            SetupStatus.INCOMPLETE: {SetupStatus.INCOMPLETE, SetupStatus.COMPLETE},
            SetupStatus.COMPLETE: {SetupStatus.COMPLETE},
        }
        if value not in valid[current]:
            raise serializers.ValidationError(
                f"Cannot transition setup_status from '{current}' to '{value}'."
            )
        return value

    POST_PICK_STEPS = SetupStep.after(SetupStep.PICK_SOURCE)

    def validate_organization(self, value: Organization) -> Organization:
        # Same gate for every kind of workspace: the caller must have
        # `can_add_projects` on the target. A workspace's creator holds
        # an active Owner `OrganizationManager` row (see
        # `OrganizationService.create_workspace`), so the check passes
        # cleanly on their own — no `is_personal` branch needed.
        Capabilities(self.context.get('request')).require(
            'can_add_projects', organization=value,
        )
        if self.instance is not None and self.instance.organization_id != value.id:
            self._require_members_enrolled_in(value)
        return value

    def _require_members_enrolled_in(self, target: Organization) -> None:
        """Block a workspace move when any active non-owner member
        isn't in the target org. Access is the sole gate — leaving a
        member behind would strand them in an org they don't belong to
        (and start draining that org's billing wallet), and the source
        org's enrollment-revoke cascade would no longer reach them.
        Ask the owner to remove or re-enrol the members first."""
        from apps.projects.models import ProjectMembership

        blockers = list(
            ProjectMembership.objects
            .active()
            .filter(project=self.instance)
            .exclude(user_id=self.instance.user_id)
            .select_related('user')
        )
        if not blockers:
            return
        # Everyone still on the project must be enrolled in the
        # target workspace. Auto-created workspaces have no
        # enrollments; the lookup returns empty and every blocker
        # stays, which is the right answer — you can only move a
        # multi-member project to a workspace whose members you can
        # verify have access.
        enrolled_ids = set(
            Enrollment.objects
            .filter(
                organization=target,
                user_id__in=[m.user_id for m in blockers],
                status=EnrollmentStatus.ACTIVE,
            )
            .values_list('user_id', flat=True)
        )
        blockers = [m for m in blockers if m.user_id not in enrolled_ids]
        if not blockers:
            return
        names = ', '.join(
            (m.user.email or f'user #{m.user_id}') for m in blockers
        )
        raise serializers.ValidationError(
            f"These members aren't in that organisation: {names}. "
            'Remove them or add them to the target organisation before '
            'moving the project.'
        )

    def validate(self, attrs: dict) -> dict:
        # Training identity, filled from the account when the request
        # left it out. Done here rather than in `create()` because the
        # view charges the workspace's project quota *before* saving —
        # rejecting a blank identity any later burns a project against
        # their plan on a request that never made one.
        if self.instance is None:
            from apps.projects.services import ProjectIdentityService

            user = getattr(self.context.get('request'), 'user', None)
            if user is not None:
                ProjectIdentityService().for_new_project(attrs, user=user, organization=self._target_organization(attrs))

            # Arriving with a repository means the source is already
            # settled, so the project picks up where the create wizard
            # left off: reviewer access, then the Code Sandbox, then
            # the EM.
            if attrs.get('repo_full_name'):
                attrs['setup_step'] = SetupStep.repo_settled_step()

        self._guard_repo_not_taken_in_workspace(attrs)

        # `setup_step` is only meaningful while setup is still incomplete.
        is_complete = (
            self.instance and self.instance.setup_status == SetupStatus.COMPLETE
        )
        if is_complete and 'setup_step' in attrs:
            raise serializers.ValidationError(
                {'setup_step': 'Cannot be changed once setup is complete.'}
            )

        # Path B requires a repo before setup can be marked complete.
        # Catches the historic bug where `selected_repo_id` was set but
        # `repo_full_name` was never persisted (fire-and-forget PATCH on
        # the FE source-step handler) and setup_status still advanced.
        if self.instance and attrs.get('setup_status') == SetupStatus.COMPLETE:
            path = attrs.get('setup_path', self.instance.setup_path)
            repo = attrs.get('repo_full_name', self.instance.repo_full_name)
            if path == SetupPath.EXISTING and not repo:
                raise serializers.ValidationError({
                    'setup_status': (
                        "Can't complete setup on Path B without a "
                        '`repo_full_name`.'
                    ),
                })

        # Setup steps after pick-source assume the repo has been picked.
        # Reject the transition rather than letting the project land in
        # an inconsistent state that the FE can't recover from.
        next_step = attrs.get('setup_step')
        if next_step in self.POST_PICK_STEPS:
            repo = attrs.get(
                'repo_full_name',
                self.instance.repo_full_name if self.instance else '',
            )
            if not repo:
                raise serializers.ValidationError({
                    'setup_step': (
                        'Cannot advance past pick-source without a '
                        '`repo_full_name`.'
                    ),
                })

        return attrs
