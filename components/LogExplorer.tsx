"use client";

import { useEffect, useState } from "react";
import CodeSnippet from "@/components/CodeSnippet";
import SecurityReport, { THREATS } from "@/components/SecurityReport";

export type Project = "portfolio" | "class" | "report";

export type LogEntry = {
  project: Project;
  no: string;
  status: string;
  tag: string;
  title: string;
  learned: string;
  file: string;
  code: string;
  check?: string;
  before?: string;
  vuln?: boolean;
};

// 태그를 4개 계열로 묶어 색을 나눕니다. 새 태그는 여기에 추가하세요. (없으면 기본 색)
const TAG_GROUP: Record<string, "input" | "access" | "infra"> = {
  input: "input",
  validation: "input",
  nosql: "input",
  xss: "input",
  "server-side": "input",
  "server-trust": "input",
  auth: "access",
  authz: "access",
  rbac: "access",
  session: "access",
  idor: "access",
  csrf: "access",
  headers: "infra",
  "rate-limit": "infra",
  secrets: "infra",
  disclosure: "infra",
};

// 접힌 줄에 보여 줄 한 줄 요약: 설명의 첫 문장입니다.
function firstSentence(text: string) {
  return text.split(/(?<=[.!?])\s/)[0];
}

// 처음 방문한 사람이 먼저 볼 대표 항목입니다. (프로젝트-번호)
const FEATURED = "portfolio-09";

function LogItem({ log, index }: { log: LogEntry; index: number }) {
  const featured = `${log.project}-${log.no}` === FEATURED;
  const [open, setOpen] = useState(featured);
  const [showBefore, setShowBefore] = useState(false);
  const hasBefore = Boolean(log.before);
  const vulnerable = hasBefore && showBefore;

  return (
    <li
      className={`log-row${log.vuln ? " log-row-vuln" : ""}`}
      style={{ ["--n" as string]: index }}
    >
      <details
        open={open}
        onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="log-sum">
          <span className="log-no">#{log.no}</span>
          <h2 className="log-sum-title">{log.title}</h2>
          <span className="log-sum-excerpt">{firstSentence(log.learned)}</span>
          <span className="log-sum-tags">
            <span className={`log-tag log-tag-${TAG_GROUP[log.tag] ?? "etc"}`}>
              [{log.tag}]
            </span>
            {featured && <span className="log-pill log-pill-pick">대표</span>}
            {log.vuln && (
              <span className="log-pill log-pill-fix">VULN → FIXED</span>
            )}
          </span>
          <span className="log-chev" aria-hidden="true">
            ▸
          </span>
        </summary>
        <div className="log-body">
          <div className="log-text">
            {featured && (
              <p className="log-pick-note">처음 보신다면 여기부터 읽어 보세요.</p>
            )}
            <p className="log-learned">{log.learned}</p>
            {log.check && (
              <p className="log-check">
                <span>확인 방법</span>
                {log.check}
              </p>
            )}
            {hasBefore && (
              <button
                type="button"
                className="log-toggle"
                aria-pressed={showBefore}
                onClick={() => setShowBefore((v) => !v)}
              >
                {showBefore ? "$ 수정한 코드 보기" : "$ 취약했던 코드 보기"}
              </button>
            )}
          </div>
          <CodeSnippet
            file={log.file}
            code={vulnerable && log.before ? log.before : log.code}
            label={hasBefore ? (vulnerable ? "VULN" : "FIXED") : undefined}
            tone={vulnerable ? "vuln" : "fixed"}
          />
        </div>
      </details>
    </li>
  );
}

const PROJECTS: { id: Project; label: string; dir: string }[] = [
  { id: "portfolio", label: "개인 포트폴리오", dir: "~/projects/portfolio" },
  { id: "class", label: "수업 프로젝트", dir: "~/projects/class-practice" },
  { id: "report", label: "보안 점검 리포트", dir: "~/projects/portfolio" },
];

export default function LogExplorer({ logs }: { logs: LogEntry[] }) {
  const [project, setProject] = useState<Project>("portfolio");
  const [onlyVuln, setOnlyVuln] = useState(false);

  // 홈에서 /log#report 로 들어오면 리포트 탭을 바로 보여줍니다.
  useEffect(() => {
    if (window.location.hash === "#report") setProject("report");
  }, []);

  function pick(id: Project) {
    setProject(id);
    try {
      window.history.replaceState(null, "", id === "report" ? "#report" : "#");
    } catch {
      // 주소 갱신에 실패해도 탭 전환은 그대로 동작합니다.
    }
  }

  const visible = logs
    .filter((l) => l.project === project)
    .sort((a, b) => a.no.localeCompare(b.no));
  const current = PROJECTS.find((p) => p.id === project) ?? PROJECTS[0];

  const topics = new Set(visible.map((l) => l.tag)).size;
  const defended = visible.filter((l) => l.vuln).length;

  const list = onlyVuln && defended > 0 ? visible.filter((l) => l.vuln) : visible;

  return (
    <div>
      <div className="log-tabs" role="tablist" aria-label="보기 선택">
        {PROJECTS.map((p) => (
          <button
            type="button"
            role="tab"
            key={p.id}
            className="log-tab"
            aria-selected={project === p.id}
            onClick={() => pick(p.id)}
          >
            {p.label}
            <span className="log-chip-n">
              {p.id === "report"
                ? THREATS.length
                : logs.filter((l) => l.project === p.id).length}
            </span>
          </button>
        ))}
      </div>

      {project === "report" ? (
        <SecurityReport />
      ) : (
        <>
          <div className="log-bar">
            <p className="log-cmd" aria-live="polite">
              <span aria-hidden="true">$ </span>
              cd {current.dir} &amp;&amp; git log
              <span className="log-cmd-n">
                {" "}
                — {list.length}개 기록
                {defended > 0 && ` · ${defended}개 직접 방어`}
                {` · 주제 ${topics}개`}
              </span>
            </p>
            {defended > 0 && (
              <button
                type="button"
                className="log-chip"
                aria-pressed={onlyVuln}
                onClick={() => setOnlyVuln((v) => !v)}
              >
                직접 방어한 것만 보기
              </button>
            )}
          </div>
          <ol className="log-list" key={project}>
            {list.map((log, i) => (
              <LogItem log={log} index={i} key={`${log.project}-${log.no}`} />
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
