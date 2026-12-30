import { useEffect, useMemo, useState } from "react";
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Plus,
  Users,
  UserRound,
} from "lucide-react";
import { DashboardPage } from "./DashboardPage";
import {
  createOracleTask,
  fetchAttendance,
  fetchCommandCentre,
  fetchTeam,
  fetchTeamCommandCentre,
  updateOracleTask,
  type AuthProfile,
} from "../lib/apiClient";
import { Badge } from "../components/Badge";
import { clientName, isActiveRole, roleAging } from "../lib/domain";
import type { CandidateSubmission, Client, Role } from "../types/recruitment";

type Props = {
  profile: AuthProfile;
  clients: Client[];
  roles: Role[];
  candidates: CandidateSubmission[];
};

type MetricTone = "brand" | "soft" | "deep" | "ink";

function Metric({
  label,
  value,
  detail,
  Icon,
  tone = "brand",
}: {
  label: string;
  value: string | number;
  detail: string;
  Icon: typeof Users;
  tone?: MetricTone;
}) {
  const tones: Record<MetricTone, string> = {
    brand: "from-brand-50 via-white to-brand-50 border-brand-100 text-brand-700",
    soft:
      "from-brand-50 via-white to-brand-50 border-brand-100 text-brand-700",
    deep:
      "from-brand-50 via-white to-brand-100 border-brand-100 text-brand-700",
    ink: "from-brand-50 via-white to-brand-100 border-brand-100 text-brand-700",
  };
  return (
    <div
      className={`rounded-2xl border bg-gradient-to-br p-5 shadow-soft ${tones[tone]}`}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-600">{label}</span>
        <span className="rounded-xl bg-white/80 p-2 shadow-sm">
          <Icon size={18} />
        </span>
      </div>
      <div className="mt-3 text-3xl font-semibold text-ink">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{detail}</div>
    </div>
  );
}

function ExecutiveDashboard({ profile, roles, candidates }: Props) {
  const [centre, setCentre] = useState<Awaited<
    ReturnType<typeof fetchCommandCentre>
  > | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  useEffect(() => {
    setCentre(null);
    setError(null);
    void fetchCommandCentre()
      .then(setCentre)
      .catch((reason) =>
        setError(
          reason instanceof Error
            ? reason.message
            : "Unable to load your daily command centre.",
        ),
      );
  }, [retryNonce]);
  async function completeTask(taskId: string) {
    setBusyTaskId(taskId);
    setError(null);
    setActionMessage(null);
    try {
      await updateOracleTask(taskId, { status: "Completed" });
      setCentre((current) =>
        current
          ? {
              ...current,
              tasks: current.tasks.filter((task) => task.id !== taskId),
              performance: {
                ...current.performance,
                open_tasks: Math.max(0, current.performance.open_tasks - 1),
                completed_tasks_today:
                  current.performance.completed_tasks_today + 1,
              },
            }
          : current,
      );
      setActionMessage("Task marked complete.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to complete this task.",
      );
    } finally {
      setBusyTaskId(null);
    }
  }
  if (error)
    return (
      <div className="glass-panel p-8 text-center text-sm text-brand-700" role="alert">
        <p>{error}</p>
        <button type="button" className="btn-secondary mt-4" onClick={() => setRetryNonce((current) => current + 1)}>Retry loading your command centre</button>
      </div>
    );
  if (!centre)
    return (
      <div className="glass-panel p-8 text-center text-sm text-slate-500">
        Loading your day...
      </div>
    );
  const active = candidates.filter(
    (candidate) => !["Rejected", "Selected"].includes(candidate.status),
  );
  return (
    <div className="grid gap-6">
      <section>
        <p className="label text-brand-700">My Day</p>
        <h2 className="mt-2 text-2xl font-semibold">
          Good morning, {profile.full_name || profile.username}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Your highest-priority recruitment work for today.
        </p>
      </section>
      {error && (
        <div
          role="alert"
          className="rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700"
        >
          {error}
        </div>
      )}
      {actionMessage && (
        <div role="status" className="rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700">
          {actionMessage}
        </div>
      )}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Open tasks"
          value={centre.performance.open_tasks}
          detail="Calls, feedback and follow-ups"
          Icon={ClipboardList}
          tone="brand"
        />
        <Metric
          label="Overdue"
          value={centre.performance.overdue_tasks}
          detail="Needs attention first"
          Icon={Clock3}
          tone="deep"
        />
        <Metric
          label="My candidates"
          value={active.length}
          detail="Active assigned candidates"
          Icon={UserRound}
          tone="soft"
        />
        <Metric
          label="Completed today"
          value={centre.performance.completed_tasks_today}
          detail="Tasks closed today"
          Icon={CheckCircle2}
          tone="ink"
        />
      </section>
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="glass-panel overflow-hidden">
          <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
            Today’s priorities
          </div>
          {centre.tasks.length ? (
            centre.tasks.slice(0, 6).map((task) => (
              <div
                key={task.id}
                className="flex items-start justify-between gap-3 border-b border-slate-50 p-4"
              >
                <div>
                  <div className="font-semibold">{task.title}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {task.task_type.replace(/_/g, " ")} ·{" "}
                    {task.due_at
                      ? new Date(task.due_at).toLocaleString()
                      : "No due date"}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={`Complete task: ${task.title}`}
                  className="btn-secondary px-2 py-1 text-xs"
                  disabled={busyTaskId === task.id}
                  onClick={() => void completeTask(task.id)}
                >
                  {busyTaskId === task.id ? "Saving..." : "Complete"}
                </button>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              No open tasks today.
            </div>
          )}
        </div>
        <div className="glass-panel overflow-hidden">
          <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
            Interviews today
          </div>
          {centre.scheduled_interviews.length ? (
            centre.scheduled_interviews.map((interview) => (
              <div
                key={interview.application_id}
                className="flex items-center justify-between border-b border-slate-50 p-4"
              >
                <div>
                  <div className="font-semibold">
                    {interview.candidate_name || "Candidate needs review"}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {interview.status}
                  </div>
                </div>
                <span className="rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">
                  {interview.interview_date}
                </span>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              No interviews scheduled today.
            </div>
          )}
        </div>
      </section>
      <section className="glass-panel overflow-hidden">
        <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
          My candidate pipeline
        </div>
        {active.length ? (
          <div className="grid gap-3 p-5 md:grid-cols-2">
            {active.slice(0, 8).map((candidate) => (
              <div
                key={candidate.id}
                className="rounded-lg border border-slate-100 p-4"
              >
                <div className="font-semibold">{candidate.candidate_name}</div>
                <div className="mt-1 text-sm text-slate-500">
                  {roles.find((role) => role.id === candidate.role_id)
                    ?.job_title || "Role needs review"}
                </div>
                <div className="mt-2">
                  <Badge label={candidate.status} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            No active candidates assigned to you.
          </div>
        )}
      </section>
    </div>
  );
}

function LeadDashboard({ clients, roles, candidates }: Props) {
  const [team, setTeam] = useState<
    Awaited<ReturnType<typeof fetchTeam>>["users"]
  >([]);
  const [attendance, setAttendance] = useState<
    Awaited<ReturnType<typeof fetchAttendance>>["attendance"]
  >([]);
  const [teamTasks, setTeamTasks] = useState<
    Awaited<ReturnType<typeof fetchTeamCommandCentre>>["tasks"]
  >([]);
  const [loading, setLoading] = useState(true);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState("");
  const [newTaskDue, setNewTaskDue] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);
  useEffect(() => {
    setLoading(true);
    setError(null);
    const date = new Date().toISOString().slice(0, 10);
    void Promise.allSettled([
      fetchTeam(),
      fetchAttendance(date),
      fetchTeamCommandCentre(),
    ])
      .then(([teamResult, attendanceResult, taskResult]) => {
        const failures: string[] = [];
        if (teamResult.status === "fulfilled") setTeam(teamResult.value.users);
        else
          failures.push(
            teamResult.reason instanceof Error
              ? teamResult.reason.message
              : "Unable to load the HR team.",
          );
        if (attendanceResult.status === "fulfilled")
          setAttendance(attendanceResult.value.attendance);
        else
          failures.push(
            attendanceResult.reason instanceof Error
              ? attendanceResult.reason.message
              : "Unable to load attendance.",
          );
        if (taskResult.status === "fulfilled")
          setTeamTasks(taskResult.value.tasks);
        else
          failures.push(
            taskResult.reason instanceof Error
              ? taskResult.reason.message
              : "Unable to load team tasks.",
          );
        if (failures.length) setError(failures.join(" "));
      })
      .finally(() => setLoading(false));
  }, [retryNonce]);
  async function reassignTask(taskId: string, assigneeId: string) {
    setBusyTaskId(taskId);
    setError(null);
    setActionMessage(null);
    try {
      await updateOracleTask(taskId, { assignee_id: assigneeId || null });
      setTeamTasks((current) =>
        current.map((task) =>
          task.id === taskId
            ? {
                ...task,
                assignee_id: assigneeId || null,
                assignee_name:
                  team.find((member) => member.id === assigneeId)?.full_name ||
                  null,
              }
            : task,
        ),
      );
      setActionMessage("Task assignment saved.");
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to reassign this task.",
      );
    } finally {
      setBusyTaskId(null);
    }
  }
  async function createTask() {
    if (!newTaskTitle.trim() || !newTaskAssignee) {
      setError("Add a task title and assignee first.");
      return;
    }
    setCreatingTask(true);
    setError(null);
    setActionMessage(null);
    try {
      const created = await createOracleTask({
        title: newTaskTitle.trim(),
        task_type: "follow_up",
        assignee_id: newTaskAssignee,
        due_at: newTaskDue
          ? new Date(`${newTaskDue}T17:00:00`).toISOString()
          : null,
      });
      setTeamTasks((current) => [
        created as (typeof current)[number],
        ...current,
      ]);
      setNewTaskTitle("");
      setNewTaskDue("");
      setActionMessage("Team task created.");
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Unable to create the task.",
      );
    } finally {
      setCreatingTask(false);
    }
  }
  const activeRoles = roles.filter(isActiveRole);
  const unassigned = candidates.filter(
    (candidate) =>
      !candidate.assigned_to &&
      !["Rejected", "Selected"].includes(candidate.status),
  );
  const present = attendance.filter(
    (row) =>
      row.status.startsWith("Present") || row.status.startsWith("Half day"),
  ).length;
  const workload = useMemo(
    () =>
      team.map((member) => ({
        ...member,
        count: candidates.filter(
          (candidate) =>
            candidate.assigned_to === member.id &&
            !["Rejected", "Selected"].includes(candidate.status),
        ).length,
      })),
    [team, candidates],
  );
  if (loading)
    return (
      <div className="glass-panel p-8 text-center text-sm text-slate-500">
        Loading the team command centre...
      </div>
    );
  if (error && !team.length && !teamTasks.length)
    return (
      <div className="glass-panel p-8 text-center text-sm text-brand-700" role="alert">
        <p>{error}</p>
        <button type="button" className="btn-secondary mt-4" onClick={() => setRetryNonce((current) => current + 1)}>Retry loading team command centre</button>
      </div>
    );
  return (
    <div className="grid gap-6">
      {error && (
        <div
          role="alert"
          className="rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700"
        >
          {error}
        </div>
      )}
      {actionMessage && (
        <div role="status" className="rounded-md bg-brand-50 px-4 py-3 text-sm text-brand-700">
          {actionMessage}
        </div>
      )}
      <section>
        <p className="label text-brand-700">Team Command Centre</p>
        <h2 className="mt-2 text-2xl font-semibold">
          Lead today’s recruitment operation
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Coordinate people, candidates and roles from one view.
        </p>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Team present"
          value={`${present}/${team.length}`}
          detail="Attendance recorded today"
          Icon={CalendarCheck}
          tone="ink"
        />
        <Metric
          label="Unassigned"
          value={unassigned.length}
          detail="Candidates needing an owner"
          Icon={UserRound}
          tone="deep"
        />
        <Metric
          label="Active roles"
          value={activeRoles.length}
          detail="Open, in progress or on hold"
          Icon={ClipboardList}
          tone="soft"
        />
        <Metric
          label="Team members"
          value={team.length}
          detail="HR Lead and Executives"
          Icon={Users}
          tone="brand"
        />
      </section>
      <section className="grid gap-6 xl:grid-cols-2">
        <div className="glass-panel overflow-hidden">
          <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
            Team workload
          </div>
          {workload.length ? (
            workload.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between border-b border-slate-50 p-4"
              >
                <div>
                  <div className="font-semibold">{member.full_name}</div>
                  <div className="text-xs text-slate-500">
                    {member.role === "hr_lead" ? "HR Lead" : "HR Executive"}
                  </div>
                </div>
                <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                  {member.count} active
                </span>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-sm text-slate-500">
              No team members found.
            </div>
          )}
        </div>
        <div className="glass-panel overflow-hidden">
          <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
            Roles needing attention
          </div>
          {[...activeRoles]
            .sort((a, b) => roleAging(b) - roleAging(a))
            .slice(0, 6)
            .map((role) => (
              <div
                key={role.id}
                className="flex items-center justify-between border-b border-slate-50 p-4"
              >
                <div>
                  <div className="font-semibold">{role.job_title}</div>
                  <div className="text-xs text-slate-500">
                    {clientName(role.client_id, clients)}
                  </div>
                </div>
                <span className="text-sm font-semibold text-brand-800">
                  {roleAging(role)}d
                </span>
              </div>
            ))}
        </div>
      </section>
      <section className="glass-panel overflow-hidden">
        <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
          Create team task
        </div>
        <div className="p-5">
          <div className="grid gap-3 md:grid-cols-[1fr_220px_160px_auto]">
            <input
              aria-label="New task title"
              className="field"
              placeholder="Call, feedback or client follow-up"
              value={newTaskTitle}
              onChange={(event) => setNewTaskTitle(event.target.value)}
            />
            <select
              aria-label="New task assignee"
              className="field"
              value={newTaskAssignee}
              onChange={(event) => setNewTaskAssignee(event.target.value)}
            >
              <option value="">Assign to HR Executive</option>
              {team
                .filter((member) => member.role === "hr_executive")
                .map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.full_name}
                  </option>
                ))}
            </select>
            <input
              aria-label="New task due date"
              className="field"
              type="date"
              value={newTaskDue}
              onChange={(event) => setNewTaskDue(event.target.value)}
            />
            <button
              type="button"
              className="btn-primary"
              aria-label="Create team task"
              disabled={creatingTask}
              onClick={() => void createTask()}
            >
              <Plus size={15} />
              {creatingTask ? "Creating..." : "Create task"}
            </button>
          </div>
        </div>
      </section>
      <section className="glass-panel overflow-hidden">
        <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
          Team task queue
        </div>
        {teamTasks.length ? (
          teamTasks.slice(0, 10).map((task) => (
            <div
              key={task.id}
              className="flex flex-col gap-3 border-b border-slate-50 p-4 md:flex-row md:items-center md:justify-between"
            >
              <div>
                <div className="font-semibold">{task.title}</div>
                <div className="text-xs capitalize text-slate-500">
                  {task.task_type.replace(/_/g, " ")} ·{" "}
                  {task.due_at
                    ? new Date(task.due_at).toLocaleString()
                    : "No due date"}
                </div>
              </div>
              <select
                aria-label={`Assign task: ${task.title}`}
                className="field md:w-56"
                disabled={busyTaskId === task.id}
                value={task.assignee_id || ""}
                onChange={(event) =>
                  void reassignTask(task.id, event.target.value)
                }
              >
                <option value="">Unassigned</option>
                {team
                  .filter((member) => member.role === "hr_executive")
                  .map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.full_name}
                    </option>
                  ))}
              </select>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            No open team tasks.
          </div>
        )}
      </section>
      <section className="glass-panel overflow-hidden">
          <div className="border-b border-brand-100 bg-gradient-to-r from-brand-50 to-white p-5 font-semibold text-brand-900">
          Unassigned candidate queue
        </div>
        {unassigned.length ? (
          unassigned.slice(0, 8).map((candidate) => (
            <div
              key={candidate.id}
              className="flex items-center justify-between border-b border-slate-50 p-4"
            >
              <div>
                <div className="font-semibold">{candidate.candidate_name}</div>
                <div className="text-xs text-slate-500">
                  {roles.find((role) => role.id === candidate.role_id)
                    ?.job_title || "Role needs review"}
                </div>
              </div>
              <span className="rounded-full bg-brand-100 px-2 py-1 text-xs font-semibold text-brand-800">
                Needs assignment
              </span>
            </div>
          ))
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            All active candidates have an owner.
          </div>
        )}
      </section>
    </div>
  );
}

export function RoleDashboardPage(props: Props) {
  if (props.profile.role === "admin")
    return (
      <DashboardPage
        clients={props.clients}
        roles={props.roles}
        candidates={props.candidates}
      />
    );
  if (props.profile.role === "hr_lead") return <LeadDashboard {...props} />;
  return <ExecutiveDashboard {...props} />;
}
