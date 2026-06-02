import React, { useState } from 'react';
import { TrialRun, SentimentLabel } from '../types';
import { ChevronDown, Percent, Info, AlertOctagon, HelpCircle, ArrowRight } from 'lucide-react';

interface MetricsDashboardProps {
  run: TrialRun;
}

export default function MetricsDashboard({ run }: MetricsDashboardProps) {
  const [selectedCell, setSelectedCell] = useState<{
    gt: SentimentLabel;
    pred: SentimentLabel | 'error';
  } | null>(null);

  const { metrics, results } = run;
  const accuracyPct = Math.round(metrics.accuracy * 100);
  const errorPct = Math.round(metrics.parsingErrorRate * 105); // normalized metric placeholder helper

  // Styling helper for percentages
  const pctStyle = (val: number) => `${Math.round(val * 100)}%`;

  // Get snippets that fall into specific confusion matrix quadrant cell
  const getCellSnippets = (gt: SentimentLabel, pred: SentimentLabel | 'error') => {
    return results.filter((r) => r.groundTruth === gt && r.predictedParsed === pred);
  };

  const labels: SentimentLabel[] = ['positive', 'neutral', 'negative'];
  const predLabels: (SentimentLabel | 'error')[] = ['positive', 'neutral', 'negative', 'error'];

  return (
    <div className="space-y-6" id="metrics-dashboard">
      {/* 1. Overall Key Performance Indicators Card Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric Card 1: Accuracy Gauge */}
        <div className="frosted-card rounded-2xl p-6 flex items-center justify-between shadow-xl">
          <div className="space-y-1">
            <span className="text-[10px] tracking-wider uppercase font-mono text-slate-400 font-semibold">
              Overall Accuracy
            </span>
            <div className="text-3xl font-extrabold text-white">
              {pctStyle(metrics.accuracy)}
            </div>
            <p className="text-[10px] text-slate-400">
              {results.filter(r => r.status === 'match').length} of {results.length} matched label
            </p>
          </div>
          
          <div className="relative w-16 h-16 shrink-0">
            <svg className="w-16 h-16 transform -rotate-90">
              {/* Secondary gray ring */}
              <circle
                cx="32"
                cy="32"
                r="26"
                strokeWidth="5"
                stroke="rgba(255, 255, 255, 0.05)"
                fill="transparent"
              />
              {/* Primary metric ring */}
              <circle
                cx="32"
                cy="32"
                r="26"
                strokeWidth="5"
                strokeDasharray={2 * Math.PI * 26}
                strokeDashoffset={(2 * Math.PI * 26) * (1 - metrics.accuracy)}
                strokeLinecap="round"
                stroke="#3b82f6"
                fill="transparent"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center font-mono text-[11px] font-bold text-white">
              {accuracyPct}%
            </div>
          </div>
        </div>

        {/* Metric Card 2: Average Latency */}
        <div className="frosted-card rounded-2xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <span className="text-[10px] tracking-wider uppercase font-mono text-slate-400 font-semibold">
              Average Latency
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">
              {metrics.avgLatencyMs > 0 ? `${Math.round(metrics.avgLatencyMs)}ms` : '0ms'}
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">
            Inference latency per transcript call query
          </p>
        </div>

        {/* Metric Card 3: Format Failures */}
        <div className="frosted-card rounded-2xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <span className="text-[10px] tracking-wider uppercase font-mono text-slate-400 font-semibold">
              JSON/Format Failures
            </span>
            <div className={`text-3xl font-extrabold mt-1 ${metrics.parsingErrorRate > 0 ? 'text-amber-400' : 'text-white'}`}>
              {pctStyle(metrics.parsingErrorRate)}
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">
            {results.filter(r => r.predictedParsed === 'error').length} cases returned unparseable formatting
          </p>
        </div>

        {/* Metric Card 4: Evaluation Duration */}
        <div className="frosted-card rounded-2xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <span className="text-[10px] tracking-wider uppercase font-mono text-slate-400 font-semibold">
              Total Duration
            </span>
            <div className="text-3xl font-extrabold text-white mt-1">
              {(run.durationMs / 1000).toFixed(1)}s
            </div>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">
            Fully batch executed in {run.config.concurrency} modes
          </p>
        </div>
      </div>

      {/* 2. Side-By-Side Category Breakdown: Precision, Recall, F1 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(['positive', 'neutral', 'negative'] as SentimentLabel[]).map((label) => {
          let catMetrics = metrics.posMetrics;
          let color = 'blue';
          let bg = 'bg-emerald-500';
          let textLight = 'text-emerald-400 border-emerald-550/20 bg-emerald-500/10';
          if (label === 'neutral') {
            catMetrics = metrics.neuMetrics;
            color = 'amber';
            bg = 'bg-amber-500';
            textLight = 'text-amber-300 border-amber-500/20 bg-amber-500/10';
          }
          if (label === 'negative') {
            catMetrics = metrics.negMetrics;
            color = 'rose';
            bg = 'bg-rose-500';
            textLight = 'text-rose-400 border-rose-550/20 bg-rose-500/10';
          }

          return (
            <div key={label} className="frosted-card rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-3">
                <h3 className="text-xs font-bold capitalize text-white tracking-wider flex items-center gap-1.5">
                  <span className={`w-2.5 h-2.5 rounded-full ${bg}`} />
                  Category: {label}
                </h3>
                <span className="text-[10px] font-mono font-medium text-slate-300 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-md">
                  Support: {catMetrics.support}
                </span>
              </div>

              {/* Progress bars for classification stats */}
              <div className="space-y-3.5">
                {/* Precision */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-medium">
                    <span className="text-slate-400 flex items-center gap-1">
                      Precision
                      <span className="group relative">
                        <Info className="w-3 h-3 text-slate-550 hover:text-slate-400 cursor-help" />
                        <span className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 bg-slate-950 border border-white/10 text-slate-200 p-2 rounded-lg text-[9px] w-48 opacity-0 group-hover:opacity-100 transition-opacity whitespace-normal z-20 font-sans leading-tight shadow-2xl">
                          Proportion of predictions for this class that was correct. TP / (TP+FP).
                        </span>
                      </span>
                    </span>
                    <span className="font-mono text-slate-200 font-semibold">{pctStyle(catMetrics.precision)}</span>
                  </div>
                  <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                    <div style={{ width: `${catMetrics.precision * 100}%` }} className={`h-full ${bg} rounded-full transition-all`} />
                  </div>
                </div>

                {/* Recall */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-medium">
                    <span className="text-slate-400 flex items-center gap-1">
                      Recall
                      <span className="group relative">
                        <Info className="w-3 h-3 text-slate-550 hover:text-slate-400 cursor-help" />
                        <span className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 bg-slate-950 border border-white/10 text-slate-200 p-2 rounded-lg text-[9px] w-48 opacity-0 group-hover:opacity-100 transition-opacity whitespace-normal z-20 font-sans leading-tight shadow-2xl">
                          Proportion of actual instances that was correctly classified. TP / (TP+FN).
                        </span>
                      </span>
                    </span>
                    <span className="font-mono text-slate-200 font-semibold">{pctStyle(catMetrics.recall)}</span>
                  </div>
                  <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                    <div style={{ width: `${catMetrics.recall * 100}%` }} className={`h-full ${bg} rounded-full transition-all`} />
                  </div>
                </div>

                {/* F1 Score */}
                <div className="space-y-1 pt-1.5 border-t border-white/10">
                  <div className="flex justify-between text-[11px] font-bold">
                    <span className="text-slate-350 flex items-center gap-1">
                      Harmonic F1-Score
                    </span>
                    <span className="font-mono text-slate-100">{pctStyle(catMetrics.f1)}</span>
                  </div>
                  <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                    <div style={{ width: `${catMetrics.f1 * 100}%` }} className={`h-full ${bg} rounded-full transition-all`} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Sleek Interactive SVG Confusion Matrix Matrix Grid */}
      <div className="frosted-card border border-white/10 rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12">
        {/* Left: matrix visualization */}
        <div className="lg:col-span-7 p-6 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between">
          <div className="space-y-1.5">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              Confusion Matrix Benchmark Diagnostic
            </h3>
            <p className="text-[11px] text-slate-400 mr-4 leading-relaxed">
              Map true human labels (columns) against output labels generated by LLM classifier (rows). Click any quadrant tile to examine matching customer transcripts.
            </p>
          </div>

          {/* Matrix grid block */}
          <div className="my-8 select-none">
            <div className="relative max-w-sm mx-auto">
              
              {/* Outer grid headers */}
              <div className="grid grid-cols-4 gap-2 mb-2 font-mono text-[9px] text-slate-400 font-bold uppercase text-center pl-16">
                <div>Positive</div>
                <div>Neutral</div>
                <div>Negative</div>
              </div>

              {/* Rows */}
              <div className="space-y-2">
                {predLabels.map((predLbl) => {
                  return (
                    <div key={predLbl} className="flex items-center gap-2">
                      {/* Left Header label */}
                      <div className="w-16 font-mono text-[9px] text-slate-400 font-bold uppercase text-right capitalize truncate">
                        {predLbl}
                      </div>

                      {/* Content cells (For each Ground Truth column) */}
                      <div className="flex-1 grid grid-cols-3 gap-2 h-14">
                        {labels.map((gtLbl) => {
                          const matchingCount = metrics.confusionMatrix[gtLbl]?.[predLbl] || 0;
                          const cellActive = selectedCell?.gt === gtLbl && selectedCell?.pred === predLbl;

                          // Diagonal hits represent True matches
                          const isDiagonal = gtLbl === predLbl;

                          // Color schemes
                          let intensityBg = 'bg-white/5 text-slate-500 h-full border border-white/5';
                          if (matchingCount > 0) {
                            if (isDiagonal) {
                              intensityBg = matchingCount > 15 
                                ? 'bg-blue-600 text-white font-extrabold border-blue-500 shadow-lg shadow-blue-500/20'
                                : 'bg-blue-500/70 text-white font-bold border-blue-500/80';
                            } else {
                              // Classification FAIL color
                              intensityBg = predLbl === 'error'
                                ? 'bg-amber-500/20 border-amber-500/30 border text-amber-305 font-bold'
                                : 'bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold';
                            }
                          }

                          return (
                            <button
                              key={gtLbl}
                              type="button"
                              onClick={() => {
                                setSelectedCell({ gt: gtLbl, pred: predLbl });
                              }}
                              className={`rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-[1.04] outline-none ${intensityBg} ${
                                cellActive ? 'ring-2 ring-blue-500 ring-offset-2 ring-offset-[#090d22] scale-[1.03]' : ''
                              }`}
                            >
                              <span className="text-sm font-semibold">{matchingCount}</span>
                              <span className="text-[8px] opacity-70 font-mono">
                                {results.length > 0 ? `${Math.round((matchingCount / results.length) * 100)}%` : '0%'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Truth Side Banner Tag */}
              <div className="absolute -left-12 top-1/2 -rotate-90 -translate-y-1/2 font-mono text-[9px] text-slate-450 font-extrabold uppercase tracking-widest leading-none">
                Predicted Label
              </div>

              {/* GT Bottom tag */}
              <div className="text-center font-mono text-[9px] text-slate-450 font-extrabold uppercase tracking-widest mt-4 pl-16">
                Ground Truth Labeled Dataset (Human Labeled)
              </div>
            </div>
          </div>

          <div className="text-center text-[10px] text-slate-400 mt-2 font-mono flex items-center justify-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500"></span>
            <span>Correct matches (Diagonal)</span>
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500/30 border border-rose-500/40 ml-3"></span>
            <span>Mismatch errors (Off-diagonal)</span>
          </div>
        </div>

        {/* Right: selected cell list detail breakdown */}
        <div className="lg:col-span-5 p-6 bg-white/[0.02] flex flex-col h-[420px]">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">
            Quadrant Analyzer Detail
          </h3>

          {!selectedCell ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-450 italic text-xs px-6 pt-12 space-y-2">
              <HelpCircle className="w-8 h-8 text-blue-500/40" />
              <p className="leading-relaxed">Click on any active quadrant tile inside the benchmark analyzer table to inspect the exact transcripts.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col min-h-0">
              {/* Active cell label indicators */}
              <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center justify-between text-xs mb-3 shrink-0">
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-slate-400">Truth:</span>
                  <span className="capitalize font-bold text-slate-200 bg-white/10 border border-white/5 text-[10px] px-1.5 py-0.5 rounded">
                    {selectedCell.gt}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-400">Predicted:</span>
                  <span className={`capitalize font-bold text-[10px] px-1.5 py-0.5 rounded ${
                    selectedCell.pred === 'error' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/10' : 'bg-blue-500/20 text-blue-300 border border-blue-500/10'
                  }`}>
                    {selectedCell.pred}
                  </span>
                </div>

                <span className="font-mono text-[11px] font-semibold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full shrink-0">
                  {getCellSnippets(selectedCell.gt, selectedCell.pred).length} cases
                </span>
              </div>

              {/* Scrollable list items */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 pb-2">
                {getCellSnippets(selectedCell.gt, selectedCell.pred).length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic text-center py-12">
                    No evaluations located in this specified confusion quadrant.
                  </p>
                ) : (
                  getCellSnippets(selectedCell.gt, selectedCell.pred).map((item) => (
                    <div
                      key={item.id}
                      className="bg-white/5 border border-white/10 p-3 rounded-xl hover:border-white/20 transition-all shadow-xl"
                    >
                      <div className="flex justify-between items-center mb-1.5 bg-white/5 rounded-lg px-2 py-0.5 border border-white/5">
                        <span className="font-mono font-bold text-slate-400">ID #{item.id}</span>
                        <span className="text-[10px] font-mono text-slate-450">{item.latencyMs} ms</span>
                      </div>
                      <p className="text-slate-200 font-normal leading-relaxed text-[11px] px-0.5">
                        "{item.snippet}"
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-450">
                        <span>Predicted raw output:</span>
                        <span className="bg-slate-950 text-slate-300 border border-white/5 font-semibold px-2 py-0.5 text-[9px] rounded uppercase leading-none">
                          "{item.predictedRaw}"
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
