import { useMemo, useState } from "react";
import {
  Bot,
  BookOpen,
  Brain,
  Check,
  ClipboardList,
  Compass,
  Copy,
  FileText,
  Linkedin,
  ListTodo,
  MessageCircle,
  NotebookPen,
  Printer,
  Save,
  Search,
  Send,
  Sparkles,
  WandSparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  createOracleCommunication,
  createOracleTask,
  requestAIAssist,
} from "../lib/apiClient";
import type { AuthProfile } from "../lib/apiClient";
import type { CandidateSubmission, Client } from "../types/recruitment";

type Tool = "jd" | "guide" | "cv" | "profile" | "tools" | "li" | "quiz";
type BriefcaseNote = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
};
type Props = {
  profile: AuthProfile;
  clients: Client[];
  candidates: CandidateSubmission[];
};
type Guide = {
  role: string;
  summary: string;
  roleLevel?: string;
  domain?: string;
  industry?: string;
  primary: string[];
  secondary: string[];
  optional: string[];
  titles: string[];
  booleanStrings?: string[];
  glossary: string[];
  questions: string[];
  questionTypes?: string[];
  objections?: string[];
  redFlags: string[];
  checklist: string[];
  learning?: string[];
  scorecard?: string[];
  quiz?: Array<{ question: string; options: string[]; correct: number; explanation: string }>;
};
type ProfileData = Record<string, string | boolean>;
type ParsedGuide = {
  roleTitle?: string;
  roleLevel?: string;
  domain?: string;
  industry?: string;
  summary?: string;
  primarySkills?: unknown;
  secondarySkills?: unknown;
  optionalSkills?: unknown;
  titleVariants?: unknown;
  booleanStrings?: unknown;
  techGlossary?: unknown;
  interviewQuestions?: unknown;
  objectionHandling?: unknown;
  redFlags?: unknown;
  screeningChecklist?: unknown;
  scorecardCriteria?: unknown;
  roleLearning?: { dayToDay?: string; teamFit?: string };
  quiz?: unknown;
};

const storageKey = (id: string) => `truhyre-briefcase:${id}`;
const tabs: Array<{ id: Tool; label: string; icon: LucideIcon }> = [
  { id: "jd", label: "Job Description", icon: ClipboardList },
  { id: "guide", label: "Guidebook", icon: BookOpen },
  { id: "cv", label: "CV Match", icon: Search },
  { id: "profile", label: "Candidate Profile", icon: UserRound },
  { id: "tools", label: "Ask the Guidebook", icon: Bot },
  { id: "li", label: "LinkedIn Post", icon: Linkedin },
  { id: "quiz", label: "Recruiter Quiz", icon: Brain },
];
const templates = [
  [
    "Candidate call",
    "Current situation:\nNotice period:\nExpected compensation:\nReason for change:\nNext step:",
  ],
  [
    "Interview feedback",
    "Strengths:\nConcerns:\nTechnical assessment:\nCulture fit:\nRecommendation:",
  ],
  [
    "Client follow-up",
    "Role / requirement:\nCandidates discussed:\nClient feedback:\nAction owner:\nFollow-up date:",
  ],
];
const profileFields: Array<[string, string, string]> = [
  ["name", "Full Name", "e.g. Dheeraj Singh"],
  ["email", "Candidate Email", "candidate@email.com"],
  ["phone", "Contact Number", "+91 98765 43210"],
  ["location", "Current Location (City, State)", "e.g. Kalyan, Maharashtra"],
  ["company", "Current Company", "e.g. Infosys Ltd."],
  ["designation", "Current Designation", "e.g. Senior Software Engineer"],
  ["ctcCurrent", "Current CTC", "e.g. 8 LPA"],
  ["ctcExpected", "Expected CTC", "e.g. 12 LPA"],
  ["notice", "Notice Period", "e.g. 30 Days / Immediate"],
  ["totalExp", "Total Overall Experience", "e.g. 8 Years"],
  ["relevantExp", "Relevant Experience", "e.g. 6 Years"],
  ["area", "Specialised Area (optional)", "e.g. VIP / Executive Support"],
  ["areaExp", "Specialised Experience (optional)", "e.g. 3 Years"],
];

function uniqueTerms(text: string) {
  const known = [
    "react",
    "typescript",
    "javascript",
    "python",
    "java",
    "sql",
    "aws",
    "azure",
    "docker",
    "kubernetes",
    "postgresql",
    "excel",
    "salesforce",
    "recruitment",
    "talent acquisition",
    "communication",
    "leadership",
    "playwright",
    "selenium",
    "figma",
  ];
  const normalized = text.toLowerCase();
  return known.filter((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(normalized);
  });
}
function makeGuide(jd: string, ai: string): Guide {
  const parsed = parseGuideJson(ai);
  const lines = jd
    .split(/\n|[.!?]/)
    .map((x) => x.trim())
    .filter(Boolean);
  const terms = uniqueTerms(jd);
  const role =
    lines.find((x) =>
      /engineer|manager|executive|recruit|developer|designer|analyst|lead|specialist/i.test(
        x,
      ),
    ) || "Role from supplied job description";
  return {
    role: String(parsed?.roleTitle || role).slice(0, 90),
    roleLevel: String(parsed?.roleLevel || ""),
    domain: String(parsed?.domain || ""),
    industry: String(parsed?.industry || ""),
    summary:
      String(parsed?.summary || lines.slice(0, 3).join(". ")) ||
      "Confirm the role scope with the hiring manager.",
    primary: arrayOfStrings(parsed?.primarySkills).length
      ? arrayOfStrings(parsed?.primarySkills)
      : terms.slice(0, 5).length
      ? terms.slice(0, 5)
      : [
          "Role-specific experience",
          "Relevant domain knowledge",
          "Clear evidence of ownership",
        ],
    secondary: arrayOfStrings(parsed?.secondarySkills).length
      ? arrayOfStrings(parsed?.secondarySkills)
      : terms.slice(5).length
      ? terms.slice(5)
      : ["Communication", "Stakeholder management", "Problem solving"],
    optional: arrayOfStrings(parsed?.optionalSkills).length
      ? arrayOfStrings(parsed?.optionalSkills)
      : ["Certifications mentioned in the JD", "Relevant industry exposure"],
    titles: arrayOfStrings(parsed?.titleVariants).length
      ? arrayOfStrings(parsed?.titleVariants)
      : [role, `${role} - Senior`, `${role} Specialist`],
    booleanStrings: arrayOfBooleanStrings(parsed?.booleanStrings).length
      ? arrayOfBooleanStrings(parsed?.booleanStrings)
      : [
          `(${terms.slice(0, 3).join(" OR ") || "relevant skills"}) AND ("${role}")`,
          `("${role}" OR "${role} Specialist") AND (${terms.slice(0, 2).join(" OR ") || "experience"})`,
        ],
    glossary: arrayOfGlossary(parsed?.techGlossary).length
      ? arrayOfGlossary(parsed?.techGlossary).map((item) => `${item.term}: ${item.definition}`)
      : terms.length
      ? terms.map(
          (term) =>
            `${term}: Confirm the candidate can explain their hands-on use and measurable outcome.`,
        )
      : [
          "No technical terms were confidently detected — confirm the stack with the hiring manager.",
        ],
    questions: arrayOfQuestions(parsed?.interviewQuestions).length
      ? arrayOfQuestions(parsed?.interviewQuestions).map((item) => item.question)
      : [
      "Walk me through a project most similar to this role.",
      "Which requirement in this JD have you used most recently?",
      "What was your personal contribution and measurable outcome?",
    ],
    questionTypes: arrayOfQuestions(parsed?.interviewQuestions).map((item) => item.type),
    objections: arrayOfObjections(parsed?.objectionHandling).map((item) => `${item.candidateSays} → ${item.hrResponse}`),
    redFlags: arrayOfStrings(parsed?.redFlags).length ? arrayOfStrings(parsed?.redFlags) : [
      "Cannot explain personal contribution",
      "Responsibilities are stated without evidence",
      "Required skill or availability remains unconfirmed",
    ],
    checklist: arrayOfStrings(parsed?.screeningChecklist).length ? arrayOfStrings(parsed?.screeningChecklist) : [
      "Confirm current location and work preference",
      "Confirm notice period and compensation expectations",
      "Ask for a specific example for each must-have skill",
      ai
        ? "AI brief generated — review the source response below."
        : "AI response pending — use confirmed JD facts only.",
    ],
    learning: [parsed?.roleLearning?.dayToDay, parsed?.roleLearning?.teamFit]
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0),
    scorecard: arrayOfStrings(parsed?.scorecardCriteria),
    quiz: arrayOfQuiz(parsed?.quiz),
  };
}

function arrayOfStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}
function arrayOfBooleanStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item === "string" && item.trim()) return [item];
    if (item && typeof item === "object" && "string" in item && typeof item.string === "string") return [item.string];
    return [];
  });
}
function arrayOfQuiz(value: unknown): Array<{ question: string; options: string[]; correct: number; explanation: string }> {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is { question: string; options: unknown; correct: unknown; explanation: unknown } => Boolean(item && typeof item === "object" && "question" in item && typeof item.question === "string"))
    .map((item) => ({
      question: item.question,
      options: arrayOfStrings(item.options),
      correct: typeof item.correct === "number" ? item.correct : 0,
      explanation: typeof item.explanation === "string" ? item.explanation : "Review the JD evidence before deciding.",
    }));
}
function arrayOfQuestions(value: unknown): Array<{ question: string; type: string }> {
  return Array.isArray(value) ? value.filter((item): item is { question: string; type: string } => Boolean(item && typeof item.question === "string")).map((item) => ({ question: item.question, type: typeof item.type === "string" ? item.type : "question" })) : [];
}
function arrayOfObjections(value: unknown): Array<{ candidateSays: string; hrResponse: string }> {
  return Array.isArray(value) ? value.filter((item): item is { candidateSays: string; hrResponse: string } => Boolean(item && typeof item.candidateSays === "string" && typeof item.hrResponse === "string")) : [];
}
function arrayOfGlossary(value: unknown): Array<{ term: string; definition: string }> {
  return Array.isArray(value) ? value.filter((item): item is { term: string; definition: string } => Boolean(item && typeof item.term === "string" && typeof item.definition === "string")) : [];
}
function parseGuideJson(text: string): ParsedGuide | null {
  const cleaned = text.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  try {
    const parsed = JSON.parse(cleaned);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      const parsed = JSON.parse(match[0]);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }
}
function parseScore(text: string, jd: string) {
  const terms = uniqueTerms(jd);
  const lower = text.toLowerCase();
  const matched = terms.filter((term) => lower.includes(term));
  return terms.length ? Math.round((matched.length / terms.length) * 100) : 0;
}

export function BriefcasePage({ profile, clients, candidates }: Props) {
  const [tool, setTool] = useState<Tool>("jd");
  const [jd, setJd] = useState("");
  const [cv, setCv] = useState("");
  const [aiResult, setAiResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [guide, setGuide] = useState<Guide | null>(null);
  const [question, setQuestion] = useState("");
  const [chat, setChat] = useState<string[]>([]);
  const [linkedin, setLinkedin] = useState("");
  const [quiz, setQuiz] = useState<string[]>([]);
  const [notes, setNotes] = useState<BriefcaseNote[]>(() => {
    try {
      return JSON.parse(
        localStorage.getItem(storageKey(profile.id)) || "[]",
      ) as BriefcaseNote[];
    } catch {
      return [];
    }
  });
  const [noteTitle, setNoteTitle] = useState("Quick note");
  const [noteBody, setNoteBody] = useState("");
  const [candidateId, setCandidateId] = useState("");
  const [clientId, setClientId] = useState("");
  const [p, setP] = useState<ProfileData>({
    onsite: false,
    relocate: false,
    ust: false,
  });
  const [screening, setScreening] = useState<Record<string, string>>({});
  const score = useMemo(() => parseScore(cv, jd), [cv, jd]);
  const flash = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3500);
  };
  const remember = (note: BriefcaseNote) => {
    const next = [note, ...notes].slice(0, 40);
    setNotes(next);
    localStorage.setItem(storageKey(profile.id), JSON.stringify(next));
  };
  const copy = async (value: string) => {
    await navigator.clipboard?.writeText(value);
    flash("Copied to clipboard.");
  };
  async function ai(
    mode: Parameters<typeof requestAIAssist>[0],
    content: string,
  ) {
    if (!content.trim()) {
      flash("Add the source information first.");
      return "";
    }
    setBusy(true);
    try {
      const out = await requestAIAssist(mode, content);
      flash(
        mode === "polish_note"
          ? out.provider === "groq"
            ? "Note polished with AI. Please review before saving."
            : "AI provider unavailable — applied a safe local cleanup. Please review before saving."
          : out.provider === "groq"
            ? "Generated with AI. Review before using."
            : "Generated with the safe local fallback. Review before using.",
      );
      return out.result;
    } catch (error) {
      flash(
        error instanceof Error
          ? error.message
          : "AI assistance is unavailable.",
      );
      return "";
    } finally {
      setBusy(false);
    }
  }
  async function generate() {
    const result = await ai("guidebook", jd);
    if (!result) return;
    setAiResult(result);
    const nextGuide = makeGuide(jd, result);
    setGuide(nextGuide);
    const post = await ai("linkedin_post", jd);
    if (post) setLinkedin(post);
    const q = await ai("recruiter_quiz", jd);
    if (q)
      setQuiz(
        nextGuide.quiz?.length
          ? nextGuide.quiz.map((item) => item.question)
          : q
              .split(/\n+/)
              .filter((line) => /^\d+[.)]/.test(line))
              .slice(0, 5),
      );
    setTool("guide");
  }
  async function match() {
    const result = await ai(
      "cv_match",
      `JOB DESCRIPTION:\n${jd}\n\nCANDIDATE CV:\n${cv}`,
    );
    if (result) setAiResult(result);
  }
  async function ask() {
    const result = await ai(
      "guidebook_question",
      `JOB DESCRIPTION:\n${jd}\n\nQUESTION:\n${question}`,
    );
    if (result) {
      setChat((prev) => [...prev, `You: ${question}`, `Guidebook: ${result}`]);
      setQuestion("");
    }
  }
  async function polish() {
    const result = await ai("polish_note", noteBody);
    if (result) setNoteBody(result);
  }
  async function saveLocal() {
    if (!noteBody.trim()) return flash("Write a note first.");
    remember({
      id: crypto.randomUUID(),
      title: noteTitle || "Quick note",
      body: noteBody,
      createdAt: new Date().toISOString(),
    });
    setNoteBody("");
    flash("Saved to your truhyre Work Hub.");
  }
  async function saveTimeline() {
    if (!noteBody.trim() || (!candidateId && !clientId))
      return flash("Choose a candidate or client and write a note first.");
    setBusy(true);
    try {
      await createOracleCommunication({
        candidate_id: candidateId || null,
        client_id: clientId || null,
        channel: "note",
        direction: "internal",
        summary: `${noteTitle}\n${noteBody}`,
      });
      remember({
        id: crypto.randomUUID(),
        title: noteTitle,
        body: noteBody,
        createdAt: new Date().toISOString(),
      });
      setNoteBody("");
      flash("Saved to the linked record notes.");
    } catch (error) {
      flash(
        error instanceof Error ? error.message : "Unable to save to timeline.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function task() {
    if (!noteBody.trim()) return flash("Write a note first.");
    setBusy(true);
    try {
      await createOracleTask({
        title: noteTitle || "Work Hub follow-up",
        task_type: "briefcase_follow_up",
        assignee_id: profile.id,
        notes: noteBody,
      });
      flash("Created as a task in My Day.");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Unable to create task.");
    } finally {
      setBusy(false);
    }
  }
  const setProfile = (key: string, value: string | boolean) =>
    setP((prev) => ({ ...prev, [key]: value }));
  const profilePreview = useMemo(
    () =>
      [
        `Full Name: ${p.name || "Unknown — confirm"}`,
        `Candidate Email: ${p.email || "Unknown — confirm"}`,
        `Candidate Contact: ${p.phone || "Unknown — confirm"}`,
        p.ust && `Date of Birth: ${p.dob || "Unknown — confirm"}`,
        `Current Location: ${p.location || "Unknown — confirm"}`,
        p.onsite && "Willing to work onsite: Yes",
        p.relocate && "Willing to relocate: Yes",
        `Current Company: ${p.company || "Unknown — confirm"}`,
        `Current Designation: ${p.designation || "Unknown — confirm"}`,
        `Compensation: ${p.ctcCurrent || "Unknown"} current · ${p.ctcExpected || "Unknown"} expected · ${p.notice || "Unknown"} notice`,
        `Experience: ${p.totalExp || "Unknown"} overall · ${p.relevantExp || "Unknown"} relevant`,
        p.area &&
          `Specialised area: ${p.area} (${p.areaExp || "experience unknown"})`,
        `Technical screening: ${
          Object.entries(screening)
            .map(([key, value]) => `${key}: ${value}`)
            .join(" · ") || "Not completed"
        }`,
        `Reason for change: ${p.reason || "Unknown — confirm"}`,
        `Recruiter comments: ${p.comments || "Unknown — confirm"}`,
        `Recruiter: ${p.recruiter || profile.full_name}`,
      ]
        .filter(Boolean)
        .join("\n"),
    [p, screening, profile.full_name],
  );
  return (
    <div className="briefcase-shell">
      <header className="briefcase-header">
        <div className="briefcase-brand">
          <div className="briefcase-mark">
            <NotebookPen size={18} />
          </div>
          <span>truhyre</span>
        </div>
        <span className="briefcase-badge">HR Briefcase · AI-powered</span>
      </header>
      <nav className="briefcase-tabs" aria-label="HR Briefcase tools">
        {tabs.map((tab) => (
            <button
              type="button"
            key={tab.id}
            className={
              tool === tab.id ? "briefcase-tab active" : "briefcase-tab"
            }
            onClick={() => setTool(tab.id)}
          >
            <><tab.icon size={14} /> {tab.label}</>
            {tab.id === "guide" && guide ? " ✓" : ""}
          </button>
        ))}
      </nav>
      {message && (
        <div className="briefcase-toast" role="status">
          {message}
        </div>
      )}
      <section className="briefcase-main" aria-label="HR Briefcase workspace">
        {tool === "jd" && (
          <>
            <section className="briefcase-card">
              <h2><ClipboardList size={17} /> Paste Job Description</h2>
              <p className="briefcase-help">
                Start here. The guidebook, matcher, profile screening criteria,
                LinkedIn post and quiz are all generated from this role.
              </p>
              <textarea
                aria-label="Job description"
                className="briefcase-textarea large"
                value={jd}
                onChange={(e) => setJd(e.target.value)}
                placeholder="Paste the full job description here — role title, responsibilities, requirements, tech stack, everything."
              />
              <div className="briefcase-actions">
                <button
                  type="button"
                  className="briefcase-primary"
                  disabled={busy}
                  onClick={() => void generate()}
                >
                  <Sparkles size={15} /> Generate HR Briefcase
                </button>
                <button
                  type="button"
                  className="briefcase-secondary"
                  onClick={() => {
                    setJd("");
                    setGuide(null);
                    setAiResult("");
                    setLinkedin("");
                    setQuiz([]);
                  }}
                >
                  Clear
                </button>
              </div>
            </section>
            <NotesPanel
              {...{
                noteTitle,
                setNoteTitle,
                noteBody,
                setNoteBody,
                busy,
                saveLocal,
                saveTimeline,
                task,
                polish,
                candidateId,
                setCandidateId,
                clientId,
                setClientId,
                candidates,
                clients,
                notes,
                setMessage: flash,
                remember,
              }}
            />
          </>
        )}
        {tool === "guide" &&
          (!guide ? (
            <Empty text="Paste your JD and hit Generate first." icon={BookOpen} />
          ) : (
            <>
              <div className="briefcase-role-hero">
                <div>
                  <div className="briefcase-role">{guide.role}</div>
                  <div className="briefcase-role-sub">
                    {[guide.domain, guide.industry].filter(Boolean).join(" · ") || "truhyre · Recruiter guidebook"}
                  </div>
                  <div className="briefcase-chip-row">
                    {guide.roleLevel && <span className="briefcase-chip">{guide.roleLevel}</span>}
                    <span className="briefcase-chip">AI-assisted · review before use</span>
                  </div>
                </div>
                <button
                  className="briefcase-ghost"
                  onClick={() => window.print()}
                >
                  <Printer size={15} /> Print PDF
                </button>
              </div>
              <div className="briefcase-grid-2">
                <GuideList
                  title="Primary skills — must have"
                  items={guide.primary}
                />
                <GuideList
                  title="Secondary skills — good to have"
                  items={guide.secondary}
                />
              </div>
              <GuideList
                title="Optional / bonus skills"
                items={guide.optional}
              />
              <GuideList
                title="LinkedIn boolean search strings"
                items={guide.booleanStrings || []}
                copyItems
              />
              <GuideList
                title="Role learning — understand this role deeply"
                items={guide.learning?.length ? guide.learning : [guide.summary, "Listen for specific examples, measurable outcomes and the candidate’s own contribution."]}
                icon={Compass}
              />
              <GuideList
                title="Tech glossary — every term from the JD explained"
                items={guide.glossary}
              />
              <GuideList
                title="Job board title variants"
                items={guide.titles}
                copyItems
              />
              <GuideList
                title="Role learning — understand this role deeply"
                items={[
                  guide.summary,
                  "Listen for specific examples, measurable outcomes and the candidate’s own contribution.",
                ]}
              />
              <GuideList
                title="Interview questions + what good answers look like"
                items={guide.questions}
                numbered
              />
              {guide.objections?.length ? <GuideList title="Objection handling" items={guide.objections} icon={MessageCircle} /> : null}
              <div className="briefcase-grid-2">
                <GuideList
                  title="Red flags to watch for"
                  items={guide.redFlags}
                />
                <GuideList
                  title="Phone screen checklist"
                  items={guide.checklist}
                  checks
                />
              </div>
              <GuideList
                title="Candidate scorecard"
                items={guide.scorecard?.length ? guide.scorecard : ["Relevant experience", "Primary skills coverage", "Communication and ownership", "Availability and compensation fit"]}
                scorecard
              />
              {aiResult && (
                <GuideList
                  title="AI screening brief"
                  items={aiResult.split(/\n+/).filter(Boolean).slice(0, 12)}
                />
              )}
            </>
          ))}
        {tool === "cv" && (
          <>
            <section className="briefcase-card">
              <h2><Search size={17} /> CV / Resume matcher</h2>
              <p className="briefcase-help">
                Paste a candidate CV below. Generate a guidebook first so the JD
                is loaded.
              </p>
              <textarea
                aria-label="Candidate CV / Resume"
                className="briefcase-textarea large"
                value={cv}
                onChange={(e) => setCv(e.target.value)}
                placeholder="Paste the full CV or resume text here..."
              />
              <button
                type="button"
                className="briefcase-primary"
                disabled={busy || !jd}
                onClick={() => void match()}
              >
                <Search size={15} /> Match CV to JD
              </button>
            </section>
            {cv && (
              <div className="briefcase-card match-result">
                <div className="score-circle">
                  <strong>{score}%</strong>
                  <span>match</span>
                </div>
                <div>
                  <h3>
                    {score >= 70
                      ? "Strong evidence match"
                      : score >= 40
                        ? "Review before progressing"
                        : "Material gaps to clarify"}
                  </h3>
                  <p className="briefcase-help">
                    This score is a keyword signal, not a hiring decision. HR
                    should verify every requirement.
                  </p>
                  <div className="match-bars">
                    {[
                      "Experience",
                      "Relevant skills",
                      "Tools and platforms",
                      "Responsibilities",
                    ].map((label, index) => (
                      <div key={label}>
                        <span>{label}</span>
                        <div>
                          <i
                            style={{
                              width: `${Math.max(15, score - index * 8)}%`,
                            }}
                          />
                        </div>
                        <b>{Math.max(15, score - index * 8)}%</b>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="briefcase-grid-2">
                  <GuideList
                    title="Strengths"
                    items={
                      uniqueTerms(cv).length
                        ? uniqueTerms(cv).map((x) => `Evidence found for ${x}`)
                        : ["No confident matches found — verify manually."]
                    }
                    checks
                  />
                  <GuideList
                    title="Gaps / unclear"
                    items={uniqueTerms(jd)
                      .filter((x) => !cv.toLowerCase().includes(x))
                      .map((x) => `${x} is not clearly evidenced`)}
                  />
                </div>
                {aiResult && (
                  <GuideList
                    title="Explainable AI review"
                    items={aiResult.split(/\n+/).filter(Boolean).slice(0, 14)}
                  />
                )}
              </div>
            )}
          </>
        )}
        {tool === "profile" && (
          <ProfileTab
            {...{
              guide,
              p,
              setProfile,
              screening,
              setScreening,
              profilePreview,
              copy,
              clearProfile: () => {
                setP({ onsite: false, relocate: false, ust: false });
                setScreening({});
              },
            }}
          />
        )}
        {tool === "tools" && (
          <section className="briefcase-card">
            <h2><Bot size={17} /> Ask the guidebook</h2>
            <p className="briefcase-help">
              Ask anything about this role. Answers are based on the JD and
              should be reviewed.
            </p>
            <div className="chat-box">
              {chat.length ? (
                chat.map((line, i) => (
                  <div
                    key={`${line}-${i}`}
                    className={
                      line.startsWith("You:") ? "chat-line user" : "chat-line"
                    }
                  >
                    {line}
                  </div>
                ))
              ) : (
                <div className="chat-line">
                  Hi! Generate a guidebook first, then ask me anything about the
                  role.
                </div>
              )}
            </div>
            <div className="chat-row">
              <input
                className="briefcase-input"
                aria-label="Guidebook question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void ask();
                }}
                placeholder="e.g. How do I screen for this role?"
              />
              <button
                type="button"
                className="briefcase-primary"
                disabled={busy || !jd}
                onClick={() => void ask()}
              >
                <Send size={15} /> Send
              </button>
            </div>
          </section>
        )}
        {tool === "li" && (
          <section className="briefcase-card">
            <h2><Linkedin size={17} /> LinkedIn hiring post</h2>
            <p className="briefcase-help">
              Generated in truhyre’s format. Edit before copying.
            </p>
            <textarea
              aria-label="LinkedIn post"
              className="linkedin-post"
              value={
                linkedin ||
                "Generate a guidebook first to get the LinkedIn post for this role."
              }
              onChange={(e) => setLinkedin(e.target.value)}
            />
            <div className="briefcase-actions">
              <button
                type="button"
                className="briefcase-primary"
                onClick={() => void copy(linkedin)}
              >
                <Copy size={15} /> Copy Post
              </button>
              <button
                type="button"
                className="briefcase-secondary"
                disabled={busy || !jd}
                onClick={() =>
                  void ai("linkedin_post", jd).then((x) => x && setLinkedin(x))
                }
              >
                Regenerate
              </button>
            </div>
          </section>
        )}
        {tool === "quiz" && (
          <section className="briefcase-card">
            <h2><Brain size={17} /> Recruiter knowledge quiz</h2>
            <p className="briefcase-help">
              Five questions based on this JD. Take this before you start
              sourcing.
            </p>
            {quiz.length ? (
              quiz.map((q, i) => (
                <div className="quiz-row" key={`${q}-${i}`}>
                  <strong>{q}</strong>
                  <div className="quiz-options">
                    <button
                      type="button"
                      onClick={() =>
                        flash(
                          "Answer recorded — review the JD evidence before deciding.",
                        )
                      }
                    >
                      I know this
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        flash("Mark this for review with the hiring manager.")
                      }
                    >
                      Need to confirm
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <Empty text="Generate a guidebook first." icon={Brain} />
            )}
          </section>
        )}
      </section>
    </div>
  );
}

function Empty({ text, icon: Icon }: { text: string; icon: LucideIcon }) {
  return (
    <div className="briefcase-empty">
      <Icon size={30} aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}
function GuideList({
  title,
  items,
  copyItems,
  numbered,
  checks,
  scorecard,
  icon: Icon,
}: {
  title: string;
  items: string[];
  copyItems?: boolean;
  numbered?: boolean;
  checks?: boolean;
  scorecard?: boolean;
  icon?: LucideIcon;
}) {
  return (
    <div className={`briefcase-card ${scorecard ? "scorecard" : ""}`}>
      <h2>{Icon ? <Icon size={17} aria-hidden="true" /> : null}{title}</h2>
      <div className="guide-list">
        {items.length ? (
          items.map((item, i) => (
            <div key={`${item}-${i}`} className="guide-item">
              {checks ? (
                <Check size={15} className="green-icon" />
              ) : numbered ? (
                <b>{i + 1}.</b>
              ) : (
                <span className="dot" />
              )}
              {scorecard ? (
                <>
                  <span>{item}</span>
                  <span className="score-picks">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        type="button"
                        key={n}
                        onClick={(e) =>
                          e.currentTarget.classList.toggle("selected")
                        }
                      >
                        {n}
                      </button>
                    ))}
                  </span>
                </>
              ) : (
                <span>{item}</span>
              )}
              {copyItems && (
                <button
                  type="button"
                  className="mini-copy"
                  onClick={() => void navigator.clipboard?.writeText(item)}
                >
                  <Copy size={13} />
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="briefcase-help">
            No confirmed items — review the JD.
          </div>
        )}
      </div>
    </div>
  );
}
type NotesPanelProps = {
  noteTitle: string;
  setNoteTitle: (value: string) => void;
  noteBody: string;
  setNoteBody: (value: string) => void;
  busy: boolean;
  saveLocal: () => Promise<void>;
  saveTimeline: () => Promise<void>;
  task: () => Promise<void>;
  polish: () => Promise<void>;
  candidateId: string;
  setCandidateId: (value: string) => void;
  clientId: string;
  setClientId: (value: string) => void;
  candidates: CandidateSubmission[];
  clients: Client[];
  notes: BriefcaseNote[];
};
function NotesPanel({
  noteTitle,
  setNoteTitle,
  noteBody,
  setNoteBody,
  busy,
  saveLocal,
  saveTimeline,
  task,
  polish,
  candidateId,
  setCandidateId,
  clientId,
  setClientId,
  candidates,
  clients,
  notes,
}: NotesPanelProps) {
  return (
    <section className="briefcase-card notes-panel">
      <h2><NotebookPen size={17} /> Quick recruiter notes</h2>
      <div className="notes-grid">
        <div>
          <input
            className="briefcase-input"
            aria-label="Briefcase note title"
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Note title"
          />
          <textarea
            aria-label="Briefcase note"
            className="briefcase-textarea"
            value={noteBody}
            onChange={(e) => setNoteBody(e.target.value)}
            placeholder="Capture a call note, observation or next action..."
          />
          <div className="briefcase-actions">
            <button
              type="button"
              className="briefcase-secondary"
              disabled={busy}
              onClick={() => void saveLocal()}
            >
              <Save size={15} /> Save note
            </button>
            <button
              type="button"
              className="briefcase-primary"
              disabled={busy}
              onClick={() => void saveTimeline()}
            >
              <BookOpen size={15} /> Save to timeline
            </button>
            <button
              type="button"
              className="briefcase-secondary"
              disabled={busy}
              onClick={() => void task()}
            >
              <ListTodo size={15} /> Make task
            </button>
            <button
              type="button"
              className="briefcase-secondary"
              disabled={busy}
              onClick={() => void polish()}
            >
              <WandSparkles size={15} /> Polish
            </button>
          </div>
          <div className="notes-links">
            <select
              className="briefcase-select"
              aria-label="Link candidate"
              value={candidateId}
              onChange={(e) => {
                setCandidateId(e.target.value);
                if (e.target.value) setClientId("");
              }}
            >
              <option value="">Link candidate (optional)</option>
              {candidates.map((c: CandidateSubmission) => (
                <option
                  key={c.candidate_entity_id || c.id}
                  value={c.candidate_entity_id || c.id}
                >
                  {c.candidate_name}
                </option>
              ))}
            </select>
            <select
              className="briefcase-select"
              aria-label="Link client"
              value={clientId}
              onChange={(e) => {
                setClientId(e.target.value);
                if (e.target.value) setCandidateId("");
              }}
            >
              <option value="">Link client (optional)</option>
              {clients.map((c: Client) => (
                <option key={c.id} value={c.id}>
                  {c.client_name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="template-card">
          <h3>Fast templates</h3>
          {templates.map(([title, body]) => (
            <button
              type="button"
              key={title}
              onClick={() => {
                setNoteTitle(title);
                setNoteBody(body);
              }}
            >
              {title}
              <small>Ready-made recruiter structure</small>
            </button>
          ))}
        </div>
      </div>
      {notes.length > 0 && (
        <div className="recent-notes">
          {notes.slice(0, 6).map((note: BriefcaseNote) => (
            <article key={note.id}>
              <b>{note.title}</b>
              <time>{new Date(note.createdAt).toLocaleString()}</time>
              <p>{note.body}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
type ProfileTabProps = {
  guide: Guide | null;
  p: ProfileData;
  setProfile: (key: string, value: string | boolean) => void;
  screening: Record<string, string>;
  setScreening: (value: Record<string, string>) => void;
  profilePreview: string;
  copy: (value: string) => Promise<void>;
  clearProfile: () => void;
};
function ProfileTab({
  guide,
  p,
  setProfile,
  screening,
  setScreening,
  profilePreview,
  copy,
  clearProfile,
}: ProfileTabProps) {
  return (
    <section className="briefcase-profile-grid">
      <div>
        <div className="briefcase-card">
          <h2><UserRound size={17} /> Candidate details</h2>
          <button
            type="button"
            className={`briefcase-toggle ${p.ust ? "on" : ""}`}
            onClick={() => setProfile("ust", !p.ust)}
          >
            <span /> UST client — show Date of Birth field
          </button>
          <div className="profile-section">
            <h3>Basic information</h3>
            <div className="profile-fields">
              {profileFields.slice(0, 4).map(([key, label, placeholder]) => (
                <Field
                  key={key}
                  label={label}
                  value={String(p[key] || "")}
                  placeholder={placeholder}
                  onChange={(v) => setProfile(key, v)}
                />
              ))}
              {p.ust && (
                <Field
                  label="Date of Birth (UST only)"
                  value={String(p.dob || "")}
                  placeholder="DD/MM/YYYY"
                  onChange={(v) => setProfile("dob", v)}
                />
              )}
            </div>
            <div className="profile-fields">
              <Toggle
                label="Willing to work onsite"
                value={Boolean(p.onsite)}
                onClick={() => setProfile("onsite", !p.onsite)}
              />
              <Toggle
                label="Willing to relocate"
                value={Boolean(p.relocate)}
                onClick={() => setProfile("relocate", !p.relocate)}
              />
            </div>
          </div>
          <ProfileSection
            title="Employment"
            fields={profileFields.slice(4, 6)}
            p={p}
            setProfile={setProfile}
          />
          <ProfileSection
            title="Compensation details"
            fields={profileFields.slice(6, 9)}
            p={p}
            setProfile={setProfile}
          />
          <ProfileSection
            title="Experience snapshot"
            fields={profileFields.slice(9)}
            p={p}
            setProfile={setProfile}
          />
          <div className="profile-section">
            <h3>Technical screening (Yes / No)</h3>
            {(
              guide?.primary || [
                "Generate a guidebook first to see role-specific criteria.",
              ]
            ).map((item: string) => (
              <div className="screen-row" key={item}>
                <span>{item}</span>
                <select
                  className="briefcase-select"
                  value={screening[item] || ""}
                  onChange={(e) =>
                    setScreening({ ...screening, [item]: e.target.value })
                  }
                >
                  <option value="">Select</option>
                  <option>Yes</option>
                  <option>No</option>
                </select>
              </div>
            ))}
          </div>
          <ProfileSection
            title="Reason & comments"
            fields={[]}
            p={p}
            setProfile={setProfile}
            textareas
          />
        </div>
      </div>
      <div className="briefcase-preview">
        <div className="briefcase-card">
          <h2><FileText size={17} /> Profile preview</h2>
          <pre className="profile-preview">{profilePreview}</pre>
          <div className="briefcase-actions">
          <button
            type="button"
              className="briefcase-primary"
              onClick={() => void copy(profilePreview)}
            >
              <Copy size={15} /> Copy Full Profile
            </button>
            <button type="button" className="briefcase-secondary" onClick={clearProfile}>
              Clear
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
function Field({
  label,
  value,
  placeholder,
  onChange,
}: {
  label: string;
  value: string;
  placeholder: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="profile-field">
      <span>{label}</span>
      <input
        className="briefcase-input"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function ProfileSection({
  title,
  fields,
  p,
  setProfile,
  textareas = false,
}: {
  title: string;
  fields: Array<[string, string, string]>;
  p: ProfileData;
  setProfile: (key: string, value: string) => void;
  textareas?: boolean;
}) {
  return (
    <div className="profile-section">
      <h3>{title}</h3>
      {textareas ? (
        <>
          <label className="profile-field">
            <span>Reason for Change</span>
            <textarea
              className="briefcase-textarea"
              value={String(p.reason || "")}
              onChange={(e) => setProfile("reason", e.target.value)}
            />
          </label>
          <label className="profile-field">
            <span>Recruiter Comments</span>
            <textarea
              className="briefcase-textarea"
              value={String(p.comments || "")}
              onChange={(e) => setProfile("comments", e.target.value)}
            />
          </label>
          <Field
            label="Recruiter Name"
            value={String(p.recruiter || "")}
            placeholder="Your full name"
            onChange={(v) => setProfile("recruiter", v)}
          />
        </>
      ) : (
        <div className="profile-fields">
          {fields.map(([key, label, placeholder]) => (
            <Field
              key={key}
              label={label}
              value={String(p[key] || "")}
              placeholder={placeholder}
              onChange={(v) => setProfile(key, v)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
function Toggle({
  label,
  value,
  onClick,
}: {
  label: string;
  value: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`briefcase-toggle ${value ? "on" : ""}`}
      onClick={onClick}
    >
      <span />
      {label}
    </button>
  );
}
