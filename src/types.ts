export type SentimentLabel = 'positive' | 'neutral' | 'negative';

export interface DatasetItem {
  id: number;
  snippet: string;
  label: SentimentLabel;
}

export interface EvalConfig {
  backend: 'simulator' | 'gemini' | 'ollama';
  modelName: string;
  ollamaUrl: string;
  promptTemplate: string;
  concurrency: 'serial' | 'parallel';
  maxConcurrency: number;
  sampleSize: '10' | '25' | '50' | '100' | 'custom';
  customSampleSize: number;
  temperature: number;
  delayMs: number;
}

export interface EvalResultItem {
  id: number;
  snippet: string;
  groundTruth: SentimentLabel;
  predictedRaw: string;
  predictedParsed: SentimentLabel | 'error';
  status: 'match' | 'mismatch' | 'error';
  latencyMs: number;
  timestamp: string;
  errorMessage?: string;
}

export interface ClassMetrics {
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export interface TrialRun {
  id: string;
  name: string;
  timestamp: string;
  config: EvalConfig;
  results: EvalResultItem[];
  durationMs: number;
  metrics: {
    accuracy: number;
    avgLatencyMs: number;
    parsingErrorRate: number;
    totalEvaluated: number;
    posMetrics: ClassMetrics;
    neuMetrics: ClassMetrics;
    negMetrics: ClassMetrics;
    confusionMatrix: Record<SentimentLabel, Record<SentimentLabel | 'error', number>>;
  };
}

export const DEFAULT_PROMPT = `Analyze the sentiment of the following customer call transcript snippet.
Return exactly one of these three words: positive, neutral, or negative. 
Do not write any other text, explanation, or punctuation.

Snippet: "{{snippet}}"`;
