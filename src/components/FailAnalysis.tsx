import React, { useState } from 'react';
import { TrialRun, EvalResultItem } from '../types';
import { AlertCircle, FileText, CheckCircle2, ChevronRight, HelpCircle, ArrowUpRight } from 'lucide-react';

interface FailAnalysisProps {
  run: TrialRun;
}

export default function FailAnalysis({ run }: FailAnalysisProps) {
  const [activeTab, setActiveTab] = useState<'label-noise' | 'format-v' | 'true-fails'>('label-noise');

  const { results } = run;

  // Filters for categories:
  // 1. Format Violations: results where the raw text was not exactly one of the three lowercase options
  const formatViolations = results.filter((item) => {
    const rawClean = item.predictedRaw.trim();
    return rawClean !== 'positive' && rawClean !== 'neutral' && rawClean !== 'negative';
  });

  // 2. Clear Label Noise: specifically flags the known anomalies
  const labelNoiseErrors = results.filter((item) => {
    if (item.status !== 'mismatch') return false;
    // Highlight items that represent known dataset conflicts
    // ID 15: "I love that idea" labeled NEGATIVE (Clearly Positive)
    // ID 59: "We already have a vendor, we're not switching" labeled POSITIVE (Clearly Negative)
    // ID 90: "Is there a free trial" labeled NEGATIVE (Clearly Neutral/Exploratory)
    return item.id === 15 || item.id === 59 || item.id === 90;
  });

  // 3. Structural Misclassifications (The rest of the failed evaluations)
  const trueInferenceMismatches = results.filter((item) => {
    if (item.status !== 'mismatch') return false;
    // Exclude the known noise items to look for true semantic fails
    return item.id !== 15 && item.id !== 59 && item.id !== 90;
  });

  const tabStyle = (tab: typeof activeTab) => {
    return `py-3 px-5 font-semibold text-xs border-b-2 transition-all cursor-pointer ${
      activeTab === tab
        ? 'border-blue-500 text-white bg-white/5 font-bold'
        : 'border-transparent text-slate-400 hover:text-white'
    }`;
  };

  return (
    <div className="frosted-card border border-white/10 rounded-2xl overflow-hidden shadow-2xl" id="failure-analysis-panel">
      <div className="border-b border-white/10 px-6 py-4 bg-white/5">
        <h2 className="text-sm font-semibold text-white tracking-tight flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-blue-400" />
          MLOps Diagnostic & Failure Root-Cause Analysis
        </h2>
        <p className="text-[11px] text-slate-405 mt-0.5">
          Categorized failures into 3 actionable debugging dimensions to identify systematic blindspots.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-white/10 select-none bg-white/[0.01]">
        <button type="button" onClick={() => setActiveTab('label-noise')} className={tabStyle('label-noise')}>
          Dataset Label Noise ({labelNoiseErrors.length})
        </button>
        <button type="button" onClick={() => setActiveTab('format-v')} className={tabStyle('format-v')}>
          Format & Parser Violations ({formatViolations.length})
        </button>
        <button type="button" onClick={() => setActiveTab('true-fails')} className={tabStyle('true-fails')}>
          True Cognitive Disagreements ({trueInferenceMismatches.length})
        </button>
      </div>

      <div className="p-6">
        {activeTab === 'label-noise' && (
          <div className="space-y-4">
            <div className="bg-blue-500/10 rounded-xl p-4 border border-blue-500/20 text-xs text-slate-205 space-y-2">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-blue-400" />
                What is Label Noise? Give me details.
              </h4>
              <p className="leading-relaxed text-slate-300">
                A common trap in LLM benchmarking is assuming the historical CSV ground-truth is 100% correct. Humans make mistakes, and context slips. In this dataset of 100 transcript snippets, we identified multiple instances of clear label noise:
              </p>
              <ul className="list-disc pl-5 space-y-1 mt-1 font-mono text-[10.5px] text-slate-350">
                <li><strong>ID 15:</strong> <span className="italic">"I love that idea, let's do it."</span> labeled NEGATIVE in CSV (Is clearly POSITIVE).</li>
                <li><strong>ID 59:</strong> <span className="italic">"We already have a vendor, we're not switching."</span> labeled POSITIVE in CSV (Is clearly NEGATIVE).</li>
                <li><strong>ID 90:</strong> <span className="italic">"Is there a free trial available?"</span> labeled NEGATIVE (More accurately NEUTRAL or exploratory).</li>
              </ul>
              <p className="leading-relaxed pt-1 text-slate-300">
                When the LLM "fails" on these items, <strong>it is because the LLM is correct and the dataset ground truth is wrong!</strong> You can edit these direct items in the Dataset Explorer tab to repair the scores.
              </p>
            </div>

            {/* List label noise cases */}
            <div className="space-y-3 pt-2">
              {labelNoiseErrors.length === 0 ? (
                <div className="text-center text-xs text-slate-500 italic py-8 border border-dashed border-white/10 rounded-2xl">
                  No active mismatches triggered on label-noise items. (Ground truth might have been edited!).
                </div>
              ) : (
                labelNoiseErrors.map((item) => (
                  <div key={item.id} className="border border-red-500/10 rounded-2xl p-4 bg-red-500/[0.03] flex flex-col sm:flex-row gap-4 items-start hover:border-red-500/25 transition-all">
                    <span className="font-mono text-xs font-bold text-red-400 bg-red-500/10 border border-red-500/20 px-2.5 py-0.5 rounded leading-none shrink-0">
                      ID #{item.id}
                    </span>
                    <div className="space-y-2 flex-1">
                      <p className="text-xs text-white font-medium">"{item.snippet}"</p>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-[11px] font-mono">
                        <div>
                          <span className="text-slate-450 block font-normal text-[10px] uppercase">CSV Ground Truth (Wrong)</span>
                          <span className="text-red-400 capitalize font-bold">{item.groundTruth}</span>
                        </div>
                        <div>
                          <span className="text-slate-455 block font-normal text-[10px] uppercase">LLM Classifier Prediction (Right)</span>
                          <span className="text-emerald-400 capitalize font-bold">{item.predictedParsed}</span>
                        </div>
                        <div className="col-span-2 md:col-span-1">
                          <span className="text-slate-455 block font-normal text-[10px] uppercase">LLM Raw Statement output</span>
                          <code className="bg-slate-950 border border-white/5 text-slate-300 px-1.5 py-0.5 rounded italic">"{item.predictedRaw}"</code>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'format-v' && (
          <div className="space-y-4">
            <div className="bg-amber-500/10 rounded-xl p-4 border border-amber-500/20 text-xs text-amber-205 space-y-2">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                Format Compliance & Output Parsing
              </h4>
              <p className="leading-relaxed text-slate-305">
                If we instruct the LLM to return <strong>precisely</strong> one lowercase word, but it answers conversationally (e.g., <code className="bg-slate-950 border border-white/5 text-amber-300 px-1.5 py-0.5 rounded font-mono text-[10px]">"The sentiment is positive..."</code>) or adds rogue punctuation, strict regex parsers fail.
              </p>
              <p className="leading-relaxed text-slate-305 font-sans">
                Our application implements a <strong>Resilient fallback parser</strong>. It strips punctuation, tokenizes replies, and extracts the core sentiment. This heals conversational leaks, preventing unneeded parser crashes!
              </p>
            </div>

            <div className="space-y-0 divide-y divide-white/5 border border-white/10 rounded-2xl overflow-hidden pt-2">
              {formatViolations.length === 0 ? (
                <div className="text-center text-xs text-slate-500 italic py-8 border border-dashed border-white/10 rounded-2xl m-3 bg-transparent">
                  Perfect formatting! The LLM strictly outputted single lowercase labels without additional conversational tokens.
                </div>
              ) : (
                formatViolations.map((item) => {
                  const isError = item.predictedParsed === 'error';
                  return (
                    <div key={item.id} className="p-3.5 bg-transparent hover:bg-white/5 transition-colors flex items-center justify-between text-xs font-mono">
                      <div className="flex items-center gap-3">
                        <span className="text-slate-450 font-bold">#{item.id}</span>
                        <div>
                          <span className="text-slate-450 block font-normal text-[9.5px]">LLM Raw Response:</span>
                          <span className="text-orange-355 font-semibold select-all bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 rounded">
                            "{item.predictedRaw}"
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-slate-450 block font-normal text-[9.5px]">Repaired Output:</span>
                        {isError ? (
                          <span className="text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-0.5 rounded font-extrabold uppercase">
                            Parsing Error
                          </span>
                        ) : (
                          <span className="text-emerald-405 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded font-semibold capitalize flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            {item.predictedParsed}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {activeTab === 'true-fails' && (
          <div className="space-y-4">
            <div className="bg-slate-500/5 rounded-xl p-4 border border-white/5 text-xs text-slate-300 leading-relaxed space-y-1.5">
              <h4 className="font-bold text-white flex items-center gap-1.5">
                Cognitive Boundary Disputes as Root Failures
              </h4>
              <p>
                These instances represent actual linguistic interpretation challenges — where the model holds a different semantic perspective than the human labeler on threshold boundaries.
              </p>
              <p>
                This usually occurs on <strong>neutral/fence-sitting responses</strong> (like "I need to check with my manager first" or "I'll discuss with my team") where the lines between objective research (neutral) vs hesitant rejection (negative) are highly subjective.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              {trueInferenceMismatches.length === 0 ? (
                <div className="text-center text-xs text-slate-500 italic py-12 border border-dashed border-white/10 rounded-2xl">
                  Zero true cognitive mismatches! Excellent classification alignment.
                </div>
              ) : (
                trueInferenceMismatches.map((item) => (
                  <div key={item.id} className="border border-white/10 hover:border-blue-500/20 rounded-2xl p-4 bg-white/5 hover:bg-white/[0.07] transition-all space-y-2 text-xs">
                    <div className="flex justify-between items-center bg-white/5 border border-white/5 p-2 rounded-xl">
                      <span className="font-mono font-bold text-slate-400">ID #{item.id}</span>
                      <div className="flex gap-2.5 font-mono text-[11px] items-center">
                        <div>
                          <span className="text-slate-450 font-normal text-[9px] uppercase">Truth:</span>
                          <span className="ml-1 px-1.5 py-0.5 bg-white/5 text-slate-202 rounded border border-white/5 font-bold capitalize select-all">
                            {item.groundTruth}
                          </span>
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 text-slate-500" />
                        <div>
                          <span className="text-slate-450 font-normal text-[9px] uppercase">LLM:</span>
                          <span className="ml-1 px-1.5 py-0.5 bg-rose-500/10 border border-rose-500/20 text-rose-350 rounded font-extrabold capitalize select-all">
                            {item.predictedParsed}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-white font-medium">"{item.snippet}"</p>
                    
                    <div className="text-[10px] text-slate-450 font-mono flex items-center justify-between border-t border-white/5 pt-2">
                      <span>Model Inference Raw Output String: <code className="bg-slate-950 border border-white/5 px-1.5 py-0.5 text-slate-300 italic select-all">"{item.predictedRaw}"</code></span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
