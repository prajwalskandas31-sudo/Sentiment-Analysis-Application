import React, { useState } from 'react';
import { TrialRun } from '../types';
import { Scale, RotateCcw, TrendingUp, TrendingDown, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

interface RunComparatorProps {
  history: TrialRun[];
  onClearHistory: () => void;
  onDeleteRunFromHistory: (id: string) => void;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

export default function RunComparator({
  history,
  onClearHistory,
  onDeleteRunFromHistory,
  isExpanded,
  onToggleExpanded,
}: RunComparatorProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleSelectToggle = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      // Allow selecting up to 3 models simultaneously for comparison
      if (selectedIds.length < 3) {
        setSelectedIds([...selectedIds, id]);
      } else {
        // Shift out the first and add newer
        setSelectedIds([...selectedIds.slice(1), id]);
      }
    }
  };

  const selectedRuns = history.filter((run) => selectedIds.includes(run.id));

  const pctString = (val: number) => `${Math.round(val * 100)}%`;

  return (
    <div className="frosted-card border border-white/10 rounded-2xl overflow-hidden shadow-2xl" id="trial-run-history-panel">
      <div 
        onClick={onToggleExpanded}
        className="border-b border-white/10 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/5 cursor-pointer hover:bg-white/[0.08] transition-colors select-none"
      >
        <div className="flex items-center gap-3">
          {isExpanded ? (
            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          )}
          <Scale className="w-5 h-5 text-slate-400" />
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">Run History & Benchmark Matrix Comparison ({history.length})</h2>
            <p className="text-[11px] text-slate-400">Compare side-by-side performance of different models, prompts, and run configs</p>
          </div>
        </div>
        
        {history.length > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClearHistory();
            }}
            className="text-xs bg-rose-500/10 hover:bg-rose-500/15 text-rose-400 border border-rose-500/20 px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 transition-all cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear All History
          </button>
        )}
      </div>

      {isExpanded && (
        <div className="p-6 space-y-6">
        {history.length === 0 ? (
          <div className="text-center text-xs text-slate-500 italic py-12 border border-dashed border-white/10 rounded-2xl">
            No historical benchmark runs located. Complete your first evaluation run to persist benchmarks.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step 1: Selection List of Runs */}
            <div className="space-y-2">
              <span className="text-[10px] tracking-wider uppercase font-mono text-slate-400 font-bold block mb-1">
                Step 1: Choose up to 3 runs to compare ({selectedIds.length}/3 selected)
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {history.map((run) => {
                  const isChecked = selectedIds.includes(run.id);
                  return (
                    <div
                      key={run.id}
                      onClick={() => handleSelectToggle(run.id)}
                      className={`border rounded-2xl p-4 cursor-pointer transition-all flex items-start gap-3 select-none ${
                        isChecked
                          ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/30'
                          : 'border-white/10 bg-white/5 hover:bg-white/[0.08]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {}} // Controlled via card click
                        className="accent-blue-500 mt-1 md:mt-0.5 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex justify-between items-start gap-1">
                          <h4 className="text-xs font-bold text-white tracking-tight truncate leading-tight capitalize">
                            {run.name}
                          </h4>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteRunFromHistory(run.id);
                              // deselect if deleted
                              setSelectedIds(selectedIds.filter(id => id !== run.id));
                            }}
                            className="text-slate-400 hover:text-rose-450 p-0.5 rounded transition-all shrink-0"
                            title="Delete this run"
                          >
                            <Trash2 className="w-3 bg-transparent h-3" />
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-405">
                          {new Date(run.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}{' '}
                          • {run.config.backend}
                        </p>
                        <div className="flex gap-2 text-[10.5px] font-mono font-semibold pt-1 border-t border-white/5 text-blue-400">
                          <span>Accuracy: {pctString(run.metrics.accuracy)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Side-by-Side Comparison Matrix */}
            {selectedRuns.length >= 1 ? (
              <div className="space-y-6 pt-4 border-t border-white/10">
                <span className="text-[10px] tracking-wider uppercase font-mono text-slate-400 font-bold block mb-1">
                  Step 2: Compare Trial Diagnostics
                </span>

                {/* Accuracy Benchmarking Chart */}
                <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
                  <h4 className="text-xs font-semibold text-white font-mono tracking-wider flex items-center gap-1.5">
                    Accuracy Benchmarking Chart
                  </h4>
                  <div className="space-y-4 max-w-lg">
                    {selectedRuns.map((run, index) => {
                      const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500'];
                      return (
                        <div key={run.id} className="space-y-1">
                          <div className="flex justify-between text-[11px] font-medium text-slate-300">
                            <span className="capitalize font-bold">{run.name}</span>
                            <span className="font-mono">{pctString(run.metrics.accuracy)} accuracy</span>
                          </div>
                          <div className="w-full bg-white/5 h-3.5 rounded-full overflow-hidden border border-white/5">
                            <div
                              style={{ width: `${run.metrics.accuracy * 100}%` }}
                              className={`h-full ${colors[index % 3]} rounded-full transition-all duration-1000 ease-out`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Grid comparing tabular factors */}
                <div className="overflow-x-auto rounded-2xl border border-white/10">
                  <table className="w-full text-left border-collapse font-sans text-xs">
                    <thead>
                      <tr className="bg-white/5 border-b border-white/10 text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider text-center">
                        <th className="py-3.5 px-4 text-left w-48 font-mono">Evaluation Factor</th>
                        {selectedRuns.map((run, idx) => (
                          <th key={run.id} className="py-3.5 px-4 capitalize col-header font-bold text-white">
                            Run #{idx + 1}: {run.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-medium text-slate-300 text-center">
                      <tr className="hover:bg-white/[0.01]">
                        <td className="py-3.5 px-4 font-semibold text-slate-400 text-left bg-white/[0.01]">Accuracy Rate (%)</td>
                        {selectedRuns.map((run) => (
                          <td key={run.id} className="py-3.5 px-4 font-mono font-bold text-base text-blue-400">
                            {pctString(run.metrics.accuracy)}
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-white/[0.01]">
                        <td className="py-3.5 px-4 font-semibold text-slate-400 text-left bg-white/[0.01]">Average Latency</td>
                        {selectedRuns.map((run) => (
                          <td key={run.id} className="py-3.5 px-4 font-mono text-slate-205">
                            {Math.round(run.metrics.avgLatencyMs)} ms
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-white/[0.01]">
                        <td className="py-3.5 px-4 font-semibold text-slate-400 text-left bg-white/[0.01]">Inference Provider</td>
                        {selectedRuns.map((run) => (
                          <td key={run.id} className="py-3.5 px-4 font-mono capitalize text-slate-205">
                            {run.config.backend} ({run.config.sampleSize} items)
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-white/[0.01]">
                        <td className="py-3.5 px-4 font-semibold text-slate-400 text-left bg-white/[0.01]">Parsing Error Rate</td>
                        {selectedRuns.map((run) => (
                          <td key={run.id} className="py-3.5 px-4 font-mono text-rose-400">
                            {pctString(run.metrics.parsingErrorRate)}
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-white/[0.01]">
                        <td className="py-3.5 px-4 font-semibold text-slate-400 text-left bg-white/[0.01]">Positive F1 Score</td>
                        {selectedRuns.map((run) => (
                          <td key={run.id} className="py-3.5 px-4 font-mono text-emerald-400">
                            {pctString(run.metrics.posMetrics.f1)}
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-white/[0.01]">
                        <td className="py-3.5 px-4 font-semibold text-slate-400 text-left bg-white/[0.01]">Neutral F1 Score</td>
                        {selectedRuns.map((run) => (
                          <td key={run.id} className="py-3.5 px-4 font-mono text-amber-400 font-semibold">
                            {pctString(run.metrics.neuMetrics.f1)}
                          </td>
                        ))}
                      </tr>
                      <tr className="hover:bg-white/[0.01]">
                        <td className="py-3.5 px-4 font-semibold text-slate-400 text-left bg-white/[0.01]">Negative F1 Score</td>
                        {selectedRuns.map((run) => (
                          <td key={run.id} className="py-3.5 px-4 font-mono text-rose-450 font-semibold">
                            {pctString(run.metrics.negMetrics.f1)}
                           </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-white/10 text-center text-xs text-slate-500 italic">
                Check at least one benchmark run above to activate side-by-side matrices comparison views.
              </div>
            )}
          </div>
        )}
      </div>
      )}
    </div>
  );
}
