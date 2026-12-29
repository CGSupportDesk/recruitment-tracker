# Feature Inventory

| Area | Routes/components | Role scope | Evidence |
|---|---|---|---|
| Authentication | Login, session client, error/setup states | All | `LoginPage`, `apiClient`, auth tests |
| Operations | Dashboard, My Day, Work Hub | All by navigation policy | `navigation.ts`, page tests |
| Talent | Candidates, Resume DB, resume preview/search | Admin, Lead, Executive with scoped access | API authorization/search tests |
| Recruitment | Roles, Clients, Submissions, Placements | Admin/Lead/Executive policy | page and API tests |
| Attendance | Calendar, self-entry, lead approval | Executive self-entry; Lead/Admin oversight | `AttendancePage`, attendance tests |
| Reporting | Reports and chart/table states | Admin/Lead | `ReportsPage` |
| Administration | Settings, user/access management, presence | Admin | `SettingsPage`, admin tests |
| Collaboration | Team Chat and notifications | Authenticated users | `TeamChat`, AppShell |
| Career intake | Careers page and application flow | Public | `CareersPage`, API contracts |
| Notes | Candidate/client notes integrated in detail workflows | Assigned users and leads | `CommunicationNotes` |

## Conditional and empty states

Loading, API failure, retry, empty search, empty queue, unauthorized, offline/unavailable API, validation and no-results states are implemented in the relevant pages. These remain part of regression coverage.
