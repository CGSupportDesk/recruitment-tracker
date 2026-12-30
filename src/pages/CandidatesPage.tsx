import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  History,
  Search,
} from "lucide-react";
import { Modal } from "../components/Modal";
import { CommunicationNotes } from "../components/CommunicationNotes";
import {
  fetchOracleApplications,
  fetchOracleCandidateHistory,
  fetchResumePreview,
  fetchTeam,
  usesOracleApi,
} from "../lib/apiClient";
import { candidateStatuses, formatDate } from "../lib/domain";
import type {
  CandidateStatus,
  CandidateSubmission,
  Role,
  StaffRole,
} from "../types/recruitment";

interface CandidatesPageProps {
  candidates: CandidateSubmission[];
  roles: Role[];
  role: StaffRole;
  updateCandidate: (
    id: string,
    payload: Partial<
      Omit<CandidateSubmission, "id" | "created_at" | "updated_at">
    >,
  ) => Promise<void>;
}

type HistoryEvent = Awaited<
  ReturnType<typeof fetchOracleCandidateHistory>
>["events"][number];
type CandidatePatch = Partial<
  Omit<CandidateSubmission, "id" | "created_at" | "updated_at">
>;
const APPLICATION_PAGE_SIZE = 50;

function applicationToCandidate(
  application: Record<string, unknown>,
): CandidateSubmission {
  return {
    id: String(application.id),
    candidate_entity_id: application.candidate_id
      ? String(application.candidate_id)
      : undefined,
    role_id: application.role_id ? String(application.role_id) : "",
    candidate_name: String(application.candidate_name || "Name needs review"),
    date_shared: String(
      application.date_shared || application.created_at || "",
    ),
    status: String(application.status || "New") as CandidateStatus,
    remarks: (application.remarks as string | null | undefined) ?? null,
    candidate_email:
      (application.candidate_email as string | null | undefined) ?? null,
    candidate_phone:
      (application.candidate_phone as string | null | undefined) ?? null,
    resume_url: (application.resume_url as string | null | undefined) ?? null,
    resume_id: (application.resume_id as string | null | undefined) ?? null,
    resume_filename:
      (application.resume_filename as string | null | undefined) ?? null,
    resume_mime_type:
      (application.resume_mime_type as string | null | undefined) ?? null,
    source: application.source as CandidateSubmission["source"],
    assigned_to: (application.assigned_to as string | null | undefined) ?? null,
    assigned_name:
      (application.assigned_name as string | null | undefined) ?? null,
    interview_comments:
      (application.interview_comments as string | null | undefined) ?? null,
    interview_date:
      (application.interview_date as string | null | undefined) ?? null,
    created_at: String(application.created_at || ""),
    updated_at: String(application.updated_at || application.created_at || ""),
  };
}

export function CandidatesPage({
  candidates,
  roles,
  role,
  updateCandidate,
}: CandidatesPageProps) {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [team, setTeam] = useState<
    Array<{ id: string; full_name: string; role: StaffRole }>
  >([]);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [historyCandidate, setHistoryCandidate] =
    useState<CandidateSubmission | null>(null);
  const [history, setHistory] = useState<HistoryEvent[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [pageCandidates, setPageCandidates] = useState<CandidateSubmission[]>(
    [],
  );
  const [page, setPage] = useState(1);
  const [totalCandidates, setTotalCandidates] = useState(candidates.length);
  const [pageLoading, setPageLoading] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [resumeBusy, setResumeBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const applyCandidateUpdate = useCallback(
    async (id: string, payload: CandidatePatch) => {
      setActionError(null);
      setActionMessage(null);
      try {
        await updateCandidate(id, payload);
        setActionMessage('Candidate update saved.');
      } catch (reason) {
        setActionError(
          reason instanceof Error ? reason.message : "Unable to update candidate.",
        );
      }
    },
    [updateCandidate],
  );

  useEffect(() => {
    setQuery(searchParams.get("search") ?? "");
  }, [searchParams]);
  useEffect(() => {
    setTeamError(null);
    if (role === "hr_executive") return;
    void fetchTeam()
      .then((data) => setTeam(data.users))
      .catch(() => {
        setTeam([]);
        setTeamError(
          "Unable to load HR team assignments. You can continue reviewing candidates, but assignment controls may be incomplete.",
        );
      });
  }, [role]);
  const loadOraclePage = useCallback(
    async (nextPage: number) => {
      setPageLoading(true);
      setPageError(null);
      try {
        const applicationStatus = status === "All" ? undefined : status;
        const pagination = { page: nextPage, page_size: APPLICATION_PAGE_SIZE };
        const result = query.trim()
          ? await fetchOracleApplications(applicationStatus, pagination, query)
          : await fetchOracleApplications(applicationStatus, pagination);
        setPageCandidates(result.applications.map(applicationToCandidate));
        setPage(result.page ?? nextPage);
        setTotalCandidates(result.total ?? result.applications.length);
      } catch (reason) {
        setPageError(
          reason instanceof Error
            ? reason.message
            : "Unable to load this candidate page.",
        );
      } finally {
        setPageLoading(false);
      }
    },
    [query, status],
  );
  useEffect(() => {
    if (!usesOracleApi) return;
    const timer = window.setTimeout(
      () => void loadOraclePage(1),
      query.trim() ? 250 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [candidates, loadOraclePage, query]);
  const visibleCandidates = usesOracleApi ? pageCandidates : candidates;
  const filtered = useMemo(
    () =>
      usesOracleApi
        ? visibleCandidates
        : visibleCandidates.filter(
            (candidate) =>
              `${candidate.candidate_name} ${candidate.candidate_email ?? ""} ${candidate.assigned_name ?? ""}`
                .toLowerCase()
                .includes(query.toLowerCase()) &&
              (status === "All" || candidate.status === status),
          ),
    [query, status, visibleCandidates],
  );
  const jobTitle = (id: string) =>
    roles.find((roleItem) => roleItem.id === id)?.job_title || "Unknown role";

  async function downloadResume(candidate: CandidateSubmission) {
    if (!candidate.resume_id) return;
    setResumeBusy(candidate.id);
    try {
      setPageError(null);
      const blob = await fetchResumePreview(candidate.resume_id);
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = candidate.resume_filename || "resume";
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (reason) {
      setPageError(
        reason instanceof Error ? reason.message : "Unable to access the resume.",
      );
    } finally {
      setResumeBusy(null);
    }
  }

  async function openHistory(candidate: CandidateSubmission) {
    setHistoryCandidate(candidate);
    setHistory([]);
    setHistoryError(null);
    const candidateId = candidate.candidate_entity_id || candidate.id;
    if (!candidateId) {
      setHistoryError(
        "Candidate history is unavailable because this candidate has no identifier.",
      );
      return;
    }
    setHistoryLoading(true);
    try {
      setHistory((await fetchOracleCandidateHistory(candidateId)).events);
    } catch (reason) {
      setHistoryError(
        reason instanceof Error
          ? reason.message
          : "Unable to load candidate history.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  return (
    <div className="glass-panel overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Candidate database</h2>
          <p className="mt-1 text-sm text-slate-500">
            Search candidates, manage interviews, and track the pipeline.
          </p>
        </div>
        <div className="rounded-md bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
          {usesOracleApi ? totalCandidates : candidates.length} visible
          candidates
        </div>
      </div>
      <div className="flex flex-col gap-3 border-b border-slate-100 p-4 md:flex-row">
        <label className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            className="field pl-9"
            aria-label="Search candidates"
            placeholder="Search name, email, or owner"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          className="field md:w-52"
          aria-label="Filter candidates by status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option>All</option>
          {candidateStatuses.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </div>
      {teamError && (
        <p
          role="alert"
          className="mx-4 mt-4 rounded-md bg-brand-100 px-3 py-2 text-sm text-brand-900"
        >
          {teamError}
        </p>
      )}
      {pageError && (
        <div
          role="alert"
          className="mx-4 mt-4 flex flex-wrap items-center gap-3 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700"
        >
          <span className="min-w-0 flex-1">{pageError}</span>
          {usesOracleApi && <button type="button" className="btn-secondary px-2.5 py-1 text-xs" aria-label="Retry loading candidates" disabled={pageLoading} onClick={() => void loadOraclePage(page)}>{pageLoading ? 'Retrying...' : 'Retry'}</button>}
        </div>
      )}
      {actionError && (
        <p
          role="alert"
          className="mx-4 mt-4 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700"
        >
          {actionError}
        </p>
      )}
      {actionMessage && (
        <p role="status" className="mx-4 mt-4 rounded-md bg-accent-teal-soft px-3 py-2 text-sm text-accent-teal">
          {actionMessage}
        </p>
      )}
      <div className="responsive-table-container overflow-x-auto">
        <table className="responsive-table w-full min-w-[1160px]">
          <caption className="sr-only">Candidate application queue</caption>
          <thead className="table-head">
            <tr>
              {[
                "Candidate",
                "Role",
                "Source",
                "Owner",
                "Status",
                "Interview date",
                "Resume",
                "Comments",
                "History",
              ].map((heading) => (
                <th key={heading} scope="col" className="px-4 py-3">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((candidate) => (
              <tr
                key={candidate.id}
                className="border-b border-slate-50 align-top"
              >
                <td data-label="Candidate" className="table-cell">
                  <div className="font-semibold">
                    {candidate.candidate_name}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {candidate.candidate_email || "No email"} ·{" "}
                    {candidate.candidate_phone || "No phone"}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    Added {formatDate(candidate.date_shared)}
                  </div>
                </td>
                <td data-label="Role" className="table-cell">{jobTitle(candidate.role_id)}</td>
                <td data-label="Source" className="table-cell capitalize">
                  {candidate.source?.replace("_", " ") || "Role submission"}
                </td>
                <td data-label="Owner" className="table-cell">
                  {role === "hr_executive" ? (
                    candidate.assigned_name || "You"
                  ) : (
                    <select
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                      aria-label={`Assign ${candidate.candidate_name}`}
                      value={candidate.assigned_to || ""}
                      onChange={(event) =>
                        void applyCandidateUpdate(candidate.id, {
                          assigned_to: event.target.value || null,
                          status:
                            event.target.value && candidate.status === "New"
                              ? "Assigned"
                              : candidate.status,
                        })
                      }
                    >
                      <option value="">Unassigned</option>
                      <option value="auto">Auto-assign by availability</option>
                      {team
                        .filter((user) => user.role === "hr_executive")
                        .map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.full_name}
                          </option>
                        ))}
                    </select>
                  )}
                </td>
                <td data-label="Status" className="table-cell">
                  <select
                    className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                    aria-label={`Update ${candidate.candidate_name} status`}
                    value={candidate.status}
                    onChange={(event) =>
                      void applyCandidateUpdate(candidate.id, {
                        status: event.target.value as CandidateStatus,
                      })
                    }
                  >
                    {candidateStatuses.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </td>
                <td data-label="Interview date" className="table-cell">
                  <input
                    className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                    aria-label={`Interview date for ${candidate.candidate_name}`}
                    type="date"
                    value={candidate.interview_date || ""}
                    onChange={(event) =>
                      void applyCandidateUpdate(candidate.id, {
                        interview_date: event.target.value || null,
                      })
                    }
                  />
                </td>
                <td data-label="Resume" className="table-cell">
                {candidate.resume_id ? (
                  <button
                    type="button"
                    className="btn-secondary px-3 py-2 text-xs"
                    aria-label={`Download resume for ${candidate.candidate_name}`}
                    disabled={resumeBusy === candidate.id}
                    onClick={() => void downloadResume(candidate)}
                  >
                    <Download size={13} />
                    {resumeBusy === candidate.id ? 'Opening...' : 'Resume'}
                  </button>
                ) : candidate.resume_url ? (
                    <a
                      className="inline-flex items-center gap-1 text-brand-600 hover:underline"
                      href={candidate.resume_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open <ExternalLink size={13} />
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td data-label="Comments" className="table-cell">
                  <textarea
                    className="min-h-16 w-56 rounded-md border border-slate-200 px-2 py-1 text-xs"
                    aria-label={`Interview comments for ${candidate.candidate_name}`}
                    placeholder="Interview comments"
                    defaultValue={candidate.interview_comments || ""}
                    onBlur={(event) => {
                      if (
                        event.target.value !==
                        (candidate.interview_comments || "")
                      )
                        void applyCandidateUpdate(candidate.id, {
                          interview_comments: event.target.value || null,
                        });
                    }}
                  />
                </td>
                <td data-label="History" className="table-cell">
                  <button
                    type="button"
                    className="btn-secondary px-3 py-2 text-xs"
                    aria-label={`View history for ${candidate.candidate_name}`}
                    onClick={() => void openHistory(candidate)}
                  >
                    <History size={14} />
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {pageLoading && (
          <div className="p-6 text-center text-sm text-slate-500">
            Loading candidate page...
          </div>
        )}
        {!pageLoading && !filtered.length && (
          <div className="p-10 text-center text-sm text-slate-500">
            No candidates match the current filters.
          </div>
        )}
        {usesOracleApi && totalCandidates > APPLICATION_PAGE_SIZE && (
          <div className="flex items-center justify-between border-t border-slate-100 p-4">
            <button
              type="button"
              className="btn-secondary px-3 py-2"
              aria-label="Previous candidate page"
              disabled={pageLoading || page === 1}
              onClick={() => void loadOraclePage(page - 1)}
            >
              <ChevronLeft size={15} />
              Previous
            </button>
            <span className="text-sm text-slate-500">
              Page {page} of{" "}
              {Math.ceil(totalCandidates / APPLICATION_PAGE_SIZE)}
            </span>
            <button
              type="button"
              className="btn-secondary px-3 py-2"
              aria-label="Next candidate page"
              disabled={
                pageLoading ||
                page >= Math.ceil(totalCandidates / APPLICATION_PAGE_SIZE)
              }
              onClick={() => void loadOraclePage(page + 1)}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>
      <Modal
        title={`Candidate history${historyCandidate ? ` · ${historyCandidate.candidate_name}` : ""}`}
        open={Boolean(historyCandidate)}
        onClose={() => setHistoryCandidate(null)}
        width="lg"
      >
        <div>
          {historyLoading && (
            <p className="text-sm text-slate-500">Loading history...</p>
          )}
          {historyError && (
            <p className="rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
              {historyError}
            </p>
          )}
          {!historyLoading && !historyError && !history.length && (
            <p className="text-sm text-slate-500">No recorded events yet.</p>
          )}
          <div className="space-y-3">
            {history.map((event) => (
              <article
                key={event.id}
                className="rounded-lg border border-slate-100 p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-semibold capitalize">
                    {event.event_type.replace(/[._]/g, " ")}
                  </span>
                  <time className="text-xs text-slate-400">
                    {new Date(event.created_at).toLocaleString()}
                  </time>
                </div>
                <pre className="mt-2 whitespace-pre-wrap text-xs text-slate-500">
                  {JSON.stringify(event.payload, null, 2)}
                </pre>
              </article>
            ))}
          </div>
          {historyCandidate && <div className="mt-5 border-t border-slate-100 pt-5"><CommunicationNotes candidateId={historyCandidate.candidate_entity_id || historyCandidate.id} title="Candidate notes" compact /></div>}
        </div>
      </Modal>
    </div>
  );
}
