-- Support candidate searches constrained to a specific applied role.
create index if not exists ix_applications_role_candidate on applications(role_id, candidate_id);
