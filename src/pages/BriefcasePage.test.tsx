import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BriefcasePage } from "./BriefcasePage";

const api = vi.hoisted(() => ({
  createOracleCommunication: vi.fn(),
  createOracleTask: vi.fn(),
  requestAIAssist: vi.fn(),
}));

vi.mock("../lib/apiClient", () => api);

const profile = {
  id: "user-1",
  username: "executive",
  full_name: "HR Executive",
  role: "hr_executive" as const,
};

describe("BriefcasePage", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    window.localStorage.clear();
  });

  it("keeps note polishing usable and labels the deterministic fallback", async () => {
    api.requestAIAssist.mockResolvedValue({
      result: "Candidate called and confirmed.",
      provider: "local-fallback",
    });
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Briefcase note" }), {
      target: { value: "Candidate called." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Polish" }));

    expect(
      await screen.findByText(/AI provider unavailable/),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Briefcase note" })).toHaveValue(
      "Candidate called and confirmed.",
    );
  });

  it("uses the Groq success message when the provider responds", async () => {
    api.requestAIAssist.mockResolvedValue({
      result: "Polished note.",
      provider: "groq",
    });
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Briefcase note" }), {
      target: { value: "Draft note." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Polish" }));

    expect(
      await screen.findByText(/Note polished with AI/),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Briefcase note" })).toHaveValue(
      "Polished note.",
    );
  });

  it("creates a follow-up task from a Work Hub note", async () => {
    api.createOracleTask.mockResolvedValue({ id: "task-1" });
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Briefcase note" }), {
      target: { value: "Confirm the interview time with the candidate." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Make task" }));

    await waitFor(() =>
      expect(api.createOracleTask).toHaveBeenCalledWith({
        title: "Quick note",
        task_type: "briefcase_follow_up",
        assignee_id: profile.id,
        notes: "Confirm the interview time with the candidate.",
      }),
    );
    expect(await screen.findByText("Created as a task in My Day.")).toBeInTheDocument();
  });

  it("keeps the Work Hub usable when task creation fails", async () => {
    api.createOracleTask.mockRejectedValue(new Error("Task service unavailable"));
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Briefcase note" }), {
      target: { value: "Follow up with the client." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Make task" }));

    expect(await screen.findByText("Task service unavailable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Make task" })).toBeEnabled();
  });

  it("saves a linked candidate note to the communication timeline", async () => {
    api.createOracleCommunication.mockResolvedValue({ id: "communication-1" });
    render(
      <BriefcasePage
        profile={profile}
        clients={[]}
        candidates={[{
          id: "application-1",
          candidate_entity_id: "candidate-1",
          role_id: "role-1",
          candidate_name: "Candidate One",
          date_shared: "2026-10-01",
          status: "New",
          remarks: null,
          created_at: "2026-10-01",
          updated_at: "2026-10-01",
        }]}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Briefcase note" }), {
      target: { value: "Candidate confirmed availability." },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Link candidate" }), {
      target: { value: "candidate-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save to timeline" }));

    await waitFor(() =>
      expect(api.createOracleCommunication).toHaveBeenCalledWith({
        candidate_id: "candidate-1",
        client_id: null,
        channel: "note",
        direction: "internal",
        summary: "Quick note\nCandidate confirmed availability.",
      }),
    );
    expect(await screen.findByText("Saved to the linked communication timeline.")).toBeInTheDocument();
  });

  it("keeps the note draft when the communication timeline rejects a save", async () => {
    api.createOracleCommunication.mockRejectedValue(new Error("Timeline service unavailable"));
    render(
      <BriefcasePage
        profile={profile}
        clients={[]}
        candidates={[{
          id: "application-1",
          candidate_entity_id: "candidate-1",
          role_id: "role-1",
          candidate_name: "Candidate One",
          date_shared: "2026-10-01",
          status: "New",
          remarks: null,
          created_at: "2026-10-01",
          updated_at: "2026-10-01",
        }]}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Briefcase note" }), {
      target: { value: "Keep this draft for retry." },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Link candidate" }), {
      target: { value: "candidate-1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save to timeline" }));

    expect(await screen.findByText("Timeline service unavailable")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Briefcase note" })).toHaveValue("Keep this draft for retry.");
  });

  it("saves a client-linked note and clears a previously selected candidate", async () => {
    api.createOracleCommunication.mockResolvedValue({ id: "communication-2" });
    render(
      <BriefcasePage
        profile={profile}
        clients={[{
          id: "client-1",
          client_name: "Acme Hiring",
          onboarding_date: "2026-10-01",
          contact_person: null,
          contact_email: null,
          contact_phone: null,
          client_status: "Active",
          notes: null,
          created_at: "2026-10-01",
          updated_at: "2026-10-01",
        }]}
        candidates={[{
          id: "application-1",
          candidate_entity_id: "candidate-1",
          role_id: "role-1",
          candidate_name: "Candidate One",
          date_shared: "2026-10-01",
          status: "New",
          remarks: null,
          created_at: "2026-10-01",
          updated_at: "2026-10-01",
        }]}
      />,
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Briefcase note" }), {
      target: { value: "Client requested an updated shortlist." },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Link candidate" }), {
      target: { value: "candidate-1" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Link client" }), {
      target: { value: "client-1" },
    });
    expect(screen.getByRole("combobox", { name: "Link candidate" })).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "Save to timeline" }));

    await waitFor(() =>
      expect(api.createOracleCommunication).toHaveBeenCalledWith({
        candidate_id: null,
        client_id: "client-1",
        channel: "note",
        direction: "internal",
        summary: "Quick note\nClient requested an updated shortlist.",
      }),
    );
  });

  it("clears the complete candidate profile instead of only the name", () => {
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Candidate Profile" }),
    );
    fireEvent.change(screen.getByRole("textbox", { name: "Full Name" }), {
      target: { value: "A Candidate" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Candidate Email" }), {
      target: { value: "candidate@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(screen.getByRole("textbox", { name: "Full Name" })).toHaveValue("");
    expect(
      screen.getByRole("textbox", { name: "Candidate Email" }),
    ).toHaveValue("");
  });

  it("does not count java as a match for javascript", async () => {
    api.requestAIAssist.mockResolvedValue({
      result: "Safe fallback response.",
      provider: "local-fallback",
    });
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Job description" }), {
      target: { value: "JavaScript engineer" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Generate HR Briefcase" }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /Guidebook ✓/ }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByRole("button", { name: "CV Match" }));
    fireEvent.change(
      screen.getByRole("textbox", { name: "Candidate CV / Resume" }),
      { target: { value: "Java developer" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Match CV to JD" }));
    expect(await screen.findByText("0%")).toBeInTheDocument();
  });

  it("does not create a nested main landmark inside the app shell", () => {
    render(<BriefcasePage profile={profile} clients={[]} candidates={[]} />);

    expect(screen.queryAllByRole("main")).toHaveLength(0);
    expect(
      screen.getByRole("region", { name: "HR Briefcase workspace" }),
    ).toBeInTheDocument();
  });
});
