import { SentimentLabel, EvalResultItem, ClassMetrics, TrialRun, EvalConfig } from '../types';

/**
 * Parses raw LLM response text into positive, neutral, negative, or error.
 * Strips punctuation, handles explanatory text, and finds candidate matches.
 */
export function parseLLMSentiment(raw: string): SentimentLabel | 'error' {
  if (!raw) return 'error';
  
  // Transform to lowercase and remove outer quotations & common punctuation
  const clean = raw.toLowerCase().trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"']/g, "");
  
  // 1. Direct matches
  if (clean === 'positive') return 'positive';
  if (clean === 'neutral') return 'neutral';
  if (clean === 'negative') return 'negative';
  
  // 2. Contains search (for conversational or wordy LLM responses)
  const words = clean.split(/\s+/);
  
  // Edge case: if LLM output says something like "the sentiment is neutral"
  const hasPos = words.includes('positive') || clean.includes('positive');
  const hasNeg = words.includes('negative') || clean.includes('negative');
  const hasNeu = words.includes('neutral') || clean.includes('neutral');
  
  // Resolve conflicts: if multiple labels exist, we flag as error or attempt logical priority
  if (hasNeu && !hasPos && !hasNeg) return 'neutral';
  if (hasPos && !hasNeg && !hasNeu) return 'positive';
  if (hasNeg && !hasPos && !hasNeu) return 'negative';
  
  // If no words look exactly like the target, do a substring lookup
  if (clean.includes('positive')) return 'positive';
  if (clean.includes('negative')) return 'negative';
  if (clean.includes('neutral')) return 'neutral';
  
  return 'error';
}

/**
 * Computes precision, recall, f1, and support for a single sentiment class.
 */
export function computeClassMetrics(
  results: EvalResultItem[],
  target: SentimentLabel
): ClassMetrics {
  let tp = 0; // Ground Truth = target, Predicted = target
  let fp = 0; // Ground Truth != target, Predicted = target
  let fn = 0; // Ground Truth = target, Predicted != target
  let support = 0;

  for (const r of results) {
    if (r.groundTruth === target) {
      support++;
      if (r.predictedParsed === target) {
        tp++;
      } else {
        fn++;
      }
    } else {
      if (r.predictedParsed === target) {
        fp++;
      }
    }
  }

  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return { precision, recall, f1, support };
}

/**
 * Generates a full TrialRun statistics and metrics metadata package.
 */
export function createTrialRun(
  trialId: string,
  trialName: string,
  config: EvalConfig,
  results: EvalResultItem[],
  durationMs: number
): TrialRun {
  const totalEvaluated = results.length;
  if (totalEvaluated === 0) {
    return {
      id: trialId,
      name: trialName,
      timestamp: new Date().toISOString(),
      config,
      results,
      durationMs,
      metrics: {
        accuracy: 0,
        avgLatencyMs: 0,
        parsingErrorRate: 0,
        totalEvaluated: 0,
        posMetrics: { precision: 0, recall: 0, f1: 0, support: 0 },
        neuMetrics: { precision: 0, recall: 0, f1: 0, support: 0 },
        negMetrics: { precision: 0, recall: 0, f1: 0, support: 0 },
        confusionMatrix: {
          positive: { positive: 0, neutral: 0, negative: 0, error: 0 },
          neutral: { positive: 0, neutral: 0, negative: 0, error: 0 },
          negative: { positive: 0, neutral: 0, negative: 0, error: 0 }
        }
      }
    };
  }

  // Accuracy
  const correctCount = results.filter(r => r.status === 'match').length;
  const accuracy = correctCount / totalEvaluated;

  // Average Latency
  const totalLatency = results.reduce((acc, r) => acc + r.latencyMs, 0);
  const avgLatencyMs = totalLatency / totalEvaluated;

  // Parsing Errors
  const parsingErrors = results.filter(r => r.predictedParsed === 'error').length;
  const parsingErrorRate = parsingErrors / totalEvaluated;

  // Class Metrics
  const posMetrics = computeClassMetrics(results, 'positive');
  const neuMetrics = computeClassMetrics(results, 'neutral');
  const negMetrics = computeClassMetrics(results, 'negative');

  // Initial confusion matrix structure
  // Key 1: Ground Truth. Key 2: Predicted
  const confusionMatrix: Record<SentimentLabel, Record<SentimentLabel | 'error', number>> = {
    positive: { positive: 0, neutral: 0, negative: 0, error: 0 },
    neutral: { positive: 0, neutral: 0, negative: 0, error: 0 },
    negative: { positive: 0, neutral: 0, negative: 0, error: 0 }
  };

  for (const r of results) {
    const gt = r.groundTruth;
    const pred = r.predictedParsed;
    confusionMatrix[gt][pred] += 1;
  }

  return {
    id: trialId,
    name: trialName,
    timestamp: new Date().toISOString(),
    config,
    results,
    durationMs,
    metrics: {
      accuracy,
      avgLatencyMs,
      parsingErrorRate,
      totalEvaluated,
      posMetrics,
      neuMetrics,
      negMetrics,
      confusionMatrix
    }
  };
}
