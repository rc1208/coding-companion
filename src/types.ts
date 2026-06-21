export interface ExampleCase {
  id: string;
  label: string;
  input: string;
  expectedOutput: string;
  explanation?: string;
}

export interface ProblemSnapshot {
  title: string;
  slug: string;
  url: string;
  statement: string;
  constraints: string;
  examples: ExampleCase[];
}

export interface CoachTraceRequest {
  problem: ProblemSnapshot;
  selectedExample: ExampleCase;
  pseudocode: string;
  strictNoReveal: boolean;
}

export interface TraceCollection {
  name: string;
  values: string[];
  activeIndices?: number[];
}

export interface TraceStep {
  index: number;
  pseudocodeRef: string;
  action: string;
  variables: Record<string, string>;
  collections?: TraceCollection[];
  outputSoFar?: string;
  note?: string;
}

export interface CoachTraceResponse {
  summary: string;
  steps: TraceStep[];
  possibleMismatch?: string;
  hint?: string;
  confidence: "low" | "medium" | "high";
}

export interface ExtensionSettings {
  provider: "openai";
  openAiApiKey: string;
  openAiModel: string;
}

export interface HiddenReference {
  approachSummary: string;
  invariants: string[];
  complexity?: string;
}
