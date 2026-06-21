import { AlertCircle, ArrowLeft, ArrowRight, Eye, KeyRound, Loader2, RefreshCcw, Save } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { CoachTraceResponse, ExampleCase, ExtensionSettings, ProblemSnapshot, TraceStep } from "../types";
import { defaultSettings, loadSettings, saveSettings } from "../shared/storage";

type LoadState = "idle" | "loading" | "ready" | "error";

export function App() {
  const [settings, setSettings] = useState<ExtensionSettings>(defaultSettings);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [problem, setProblem] = useState<ProblemSnapshot | null>(null);
  const [problemState, setProblemState] = useState<LoadState>("idle");
  const [error, setError] = useState("");
  const [pseudocode, setPseudocode] = useState("");
  const [selectedExampleId, setSelectedExampleId] = useState("");
  const [trace, setTrace] = useState<CoachTraceResponse | null>(null);
  const [traceStepIndex, setTraceStepIndex] = useState(0);
  const [isTracing, setIsTracing] = useState(false);

  const selectedExample = useMemo(
    () => problem?.examples.find((example) => example.id === selectedExampleId) ?? problem?.examples[0],
    [problem, selectedExampleId]
  );

  useEffect(() => {
    void loadSettings().then(setSettings);
    void refreshProblem();
  }, []);

  async function refreshProblem() {
    setProblemState("loading");
    setError("");
    setTrace(null);
    setTraceStepIndex(0);

    const response = await chrome.runtime.sendMessage({ type: "GET_PROBLEM_SNAPSHOT" });
    if (response?.ok) {
      setProblem(response.problem);
      setSelectedExampleId(response.problem.examples[0]?.id ?? "");
      setProblemState("ready");
    } else {
      setProblemState("error");
      setError(response?.error ?? "Unable to read the active LeetCode problem.");
    }
  }

  async function persistSettings() {
    await saveSettings(settings);
    setSettingsSaved(true);
    window.setTimeout(() => setSettingsSaved(false), 1600);
  }

  async function createTrace() {
    if (!problem || !selectedExample) return;
    if (!pseudocode.trim()) {
      setError("Enter your pseudocode first.");
      return;
    }

    setIsTracing(true);
    setError("");
    setTrace(null);
    setTraceStepIndex(0);

    const response = await chrome.runtime.sendMessage({
      type: "CREATE_TRACE",
      payload: {
        problem,
        selectedExample,
        pseudocode,
        strictNoReveal: true
      }
    });

    if (response?.ok) {
      setTrace(response.trace);
    } else {
      setError(response?.error ?? "Unable to create a dry-run trace.");
    }
    setIsTracing(false);
  }

  const activeStep = trace?.steps[traceStepIndex];

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">LeetCode Coach</p>
          <h1>{problem?.title ?? "Pseudocode dry run"}</h1>
        </div>
        <button className="iconButton" type="button" onClick={refreshProblem} title="Refresh problem">
          <RefreshCcw size={18} />
        </button>
      </header>

      <section className="panel">
        <div className="sectionTitle">
          <KeyRound size={17} />
          <h2>Provider</h2>
        </div>
        <label className="field">
          <span>OpenAI API key</span>
          <input
            type="password"
            value={settings.openAiApiKey}
            placeholder="sk-..."
            onChange={(event) => setSettings({ ...settings, openAiApiKey: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Model</span>
          <input
            value={settings.openAiModel}
            onChange={(event) => setSettings({ ...settings, openAiModel: event.target.value })}
          />
        </label>
        <button className="secondaryButton" type="button" onClick={persistSettings}>
          <Save size={16} />
          {settingsSaved ? "Saved" : "Save settings"}
        </button>
      </section>

      <ProblemStatus state={problemState} problem={problem} error={error} />

      {problem && (
        <section className="workspace">
          <div className="field">
            <span>Example</span>
            <select value={selectedExample?.id ?? ""} onChange={(event) => setSelectedExampleId(event.target.value)}>
              {problem.examples.map((example) => (
                <option key={example.id} value={example.id}>
                  {example.label}
                </option>
              ))}
            </select>
          </div>

          {selectedExample && <ExamplePreview example={selectedExample} />}

          <label className="field">
            <span>Your pseudocode</span>
            <textarea
              value={pseudocode}
              placeholder={"Initialize pointers...\nLoop while...\nUpdate state..."}
              onChange={(event) => setPseudocode(event.target.value)}
            />
          </label>

          <button className="primaryButton" type="button" onClick={createTrace} disabled={isTracing}>
            {isTracing ? <Loader2 className="spin" size={17} /> : <Eye size={17} />}
            {isTracing ? "Tracing..." : "Visualize flow"}
          </button>
        </section>
      )}

      {error && (
        <div className="notice errorNotice">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {trace && (
        <section className="trace">
          <div className="traceHeader">
            <div>
              <p className="eyebrow">Dry run</p>
              <h2>{trace.summary}</h2>
            </div>
            <span className={`confidence ${trace.confidence}`}>{trace.confidence}</span>
          </div>

          {trace.steps.length > 0 && activeStep ? (
            <>
              <StepNavigator
                stepIndex={traceStepIndex}
                total={trace.steps.length}
                onPrevious={() => setTraceStepIndex(Math.max(0, traceStepIndex - 1))}
                onNext={() => setTraceStepIndex(Math.min(trace.steps.length - 1, traceStepIndex + 1))}
              />
              <TraceStepView step={activeStep} />
            </>
          ) : (
            <div className="emptyState">The coach could not produce structured steps for this pseudocode.</div>
          )}

          {(trace.possibleMismatch || trace.hint) && (
            <div className="coachNotes">
              {trace.possibleMismatch && (
                <p>
                  <strong>Watch:</strong> {trace.possibleMismatch}
                </p>
              )}
              {trace.hint && (
                <p>
                  <strong>Hint:</strong> {trace.hint}
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

function ProblemStatus({
  state,
  problem,
  error
}: {
  state: LoadState;
  problem: ProblemSnapshot | null;
  error: string;
}) {
  if (state === "loading") {
    return (
      <div className="notice">
        <Loader2 className="spin" size={17} />
        <span>Reading the active problem...</span>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="notice errorNotice">
        <AlertCircle size={17} />
        <span>{error}</span>
      </div>
    );
  }

  if (!problem) return null;

  return (
    <section className="problemSummary">
      <div>
        <span>{problem.examples.length} example{problem.examples.length === 1 ? "" : "s"}</span>
        <span>{problem.constraints ? "Constraints detected" : "No constraints detected"}</span>
      </div>
      <p>{problem.statement.slice(0, 240)}{problem.statement.length > 240 ? "..." : ""}</p>
    </section>
  );
}

function ExamplePreview({ example }: { example: ExampleCase }) {
  return (
    <div className="examplePreview">
      <div>
        <span>Input</span>
        <code>{example.input || "Not detected"}</code>
      </div>
      <div>
        <span>Expected</span>
        <code>{example.expectedOutput || "Not detected"}</code>
      </div>
      {example.explanation && <p>{example.explanation}</p>}
    </div>
  );
}

function StepNavigator({
  stepIndex,
  total,
  onPrevious,
  onNext
}: {
  stepIndex: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="stepNav">
      <button className="iconButton" type="button" onClick={onPrevious} disabled={stepIndex === 0} title="Previous step">
        <ArrowLeft size={18} />
      </button>
      <span>
        Step {stepIndex + 1} of {total}
      </span>
      <button className="iconButton" type="button" onClick={onNext} disabled={stepIndex === total - 1} title="Next step">
        <ArrowRight size={18} />
      </button>
    </div>
  );
}

export function TraceStepView({ step }: { step: TraceStep }) {
  return (
    <article className="stepCard">
      <p className="stepRef">{step.pseudocodeRef}</p>
      <h3>{step.action}</h3>

      {step.collections?.map((collection) => (
        <div className="collection" key={collection.name}>
          <span>{collection.name}</span>
          <div className="collectionItems">
            {collection.values.map((value, index) => (
              <code
                key={`${collection.name}-${index}`}
                className={collection.activeIndices?.includes(index) ? "activeItem" : undefined}
              >
                {value}
              </code>
            ))}
          </div>
        </div>
      ))}

      <div className="variables">
        {Object.entries(step.variables).length > 0 ? (
          Object.entries(step.variables).map(([key, value]) => (
            <div key={key}>
              <span>{key}</span>
              <code>{value}</code>
            </div>
          ))
        ) : (
          <p>No variables changed in this step.</p>
        )}
      </div>

      {step.outputSoFar && (
        <p className="output">
          <strong>Output so far:</strong> {step.outputSoFar}
        </p>
      )}
      {step.note && <p className="note">{step.note}</p>}
    </article>
  );
}
