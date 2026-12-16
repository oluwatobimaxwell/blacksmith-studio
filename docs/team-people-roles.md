# Team people: one list, with roles

Status: shipped 2026-11-30 (PRs #297, #300, #301, #302). Team workspaces and the team app only.

Where it lives: `TeamRoles` in `backend/apps/organizations/services/team_roles.py`; `Enrollment.invited_role` (migration 0027) and the enrolment of existing managers (0028) in `apps/organizations`; the role endpoint in `apps/organizations/urls/member.py`; in the team app, the role on the invite (`org-member-invite-modal`) and `MemberRoleControl` on a member's page.

## Decision

In a team workspace everyone is a member, and a role adds powers: **Owner**, **Admin**, **Billing**, **Member**. One list, one invite, one place to change a role.

The two tables stay. A person is an `Enrollment` (what puts them on projects, as now) plus, for Owner, Admin and Billing, an `OrganizationManager` row with that role. `TeamRoles` is the one owner of keeping the two in step; nothing else writes a team's manager rows.

## Rules

- Everyone in a team workspace has an active enrollment, the owner and admins included, so anyone can be put on a project. Team workspaces enrol their owner when made; a migration enrols the managers of existing ones.
- The members list counts everyone, the owner and admins included (a role is not a reason to leave someone off it, as it is in a school).
- The owner and admins reach every project in the workspace without being on it, so they can open it and add or remove its people. Billing does not.
- An invite carries a role (`Enrollment.invited_role`). Accepting it makes them a member and, for Admin or Billing, a manager with that role. One email, one link.
- Owners and admins change roles. Only the owner makes someone an admin or changes an admin's role. Nobody becomes Owner this way, and the owner's role never changes. Member means no manager row.
- Removing someone removes their enrollment and their role. The owner cannot be removed.
- Instructor is a school role and is never offered here.

## API

- The invite (`POST /organizations/<org>/enrollments/invite/`) takes `role` on a team workspace.
- `POST /organizations/<org>/members/<member_id>/role/` changes one.
- Member rows carry `role`.

## Team app

- **Members** lists everyone with their role; **Managers** goes from the team app's settings.
- The invite asks for a role. A member's page lets an owner or admin change it.

## Out of scope

- Handing the workspace to another owner.
- School and hiring workspaces, and the main app.
