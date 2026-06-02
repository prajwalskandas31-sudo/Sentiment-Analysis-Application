import React, { useState } from 'react';
import { EvalResultItem } from '../types';
import { Pause, Play, Square, Loader2, CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';

interface LiveRunMonitorProps {
  currentRunItems: EvalResultItem[];
  totalSampleCount: number;
  isEvaluating: boolean;
  isPaused: boolean;
  onPauseToggle: () => void;
  onAbort: () => void;
  elapsedMs: number;
}

export default function LiveRunMonitor({
  currentRunItems,
  totalSampleCount,
  isEvaluating,
  isPaused,
  onPauseToggle,
  onAbort,
  elapsedMs,
}: LiveRunMonitorProps) {
  const [logSearch, setLogSearch] = useState('');

  const completedCount = currentRunItems.length;
  const progressPercent = Math.min(100, Math.round((completedCount / totalSampleCount) * 105)) || 0;
  
  // Format Elapsed Time
  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000) % 60;
    const m = Math.floor(ms / 60000);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Estimated Time of Arrival (ETA)
  const calculateETA = () => {
    if (completedCount === 0 || !isEvaluating || isPaused) return '--:--';
    const msPerItem = elapsedMs / completedCount;
    const itemsLeft = totalSampleCount - completedCount;
    const etaMs = itemsLeft * msPerItem;
    return formatTime(etaMs);
  };

  const processedLogsFiltered = currentRunItems
    .filter(log => log.snippet.toLowerCase().includes(logSearch.toLowerCase()))
    .reverse(); // Show newest logs first

  return (
    <div className="frosted-card rounded-2xl shadow-xl overflow-hidden" id="active-monitor-card">
      <div className="border-b border-white/10 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/5">
        <div className="flex items-center gap-2.5">
          {isEvaluating && !isPaused ? (
            <Loader2 className="w-5 h-5 text-blue-400 animate-spin" />
          ) : (
            <Clock className="w-5 h-5 text-slate-400" />
          )}
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">Active Evaluation Monitor</h2>
            <p className="text-[11px] text-slate-450">
              {isEvaluating
                ? isPaused
                  ? 'Benchmark paused...'
                  : 'Processing batch inferences...'
                : 'Pipeline idle. Configure settings above and click Start.'}
            </p>
          </div>
        </div>

        {/* Action controls for pausing or aborting */}
        {isEvaluating && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPauseToggle}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isPaused
                  ? 'bg-amber-500/15 border-amber-500/25 text-amber-300 hover:bg-amber-500/20'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {isPaused ? <Play className="w-3.5 h-3.5 fill-amber-300 text-amber-300" /> : <Pause className="w-3.5 h-3.5 fill-slate-350 text-slate-350" />}
              {isPaused ? 'Resume Run' : 'Pause Run'}
            </button>
            <button
              type="button"
              onClick={onAbort}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 text-rose-450 hover:bg-rose-500/15 rounded-lg text-xs font-semibold transition-all"
            >
              <Square className="w-3 h-3 fill-rose-400 text-rose-400" />
              Abort Run
            </button>
          </div>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Progress Bar and Status Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2 space-y-2">
            <div className="flex justify-between items-end text-xs">
              <span className="font-semibold text-slate-350">
                Evaluation Batch Progress
              </span>
              <span className="font-mono text-slate-400 font-semibold">
                {completedCount} / {totalSampleCount} items ({Math.min(100, Math.round((completedCount/totalSampleCount)*100))}%)
              </span>
            </div>
            
            <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden border border-white/10">
              <div
                style={{ width: `${Math.min(100, (completedCount / totalSampleCount) * 100)}%` }}
                className={`h-full rounded-full transition-all duration-300 ${
                  isPaused ? 'bg-amber-450' : 'bg-blue-500'
                }`}
              />
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-3 border border-white/10 flex flex-col justify-center text-center">
            <span className="text-[10px] uppercase font-mono tracking-widest text-slate-450">
              Elapsed Time
            </span>
            <span className="text-sm font-semibold font-mono text-slate-200 mt-0.5">
              {formatTime(elapsedMs)}
            </span>
          </div>

          <div className="bg-white/5 rounded-xl p-3 border border-white/10 flex flex-col justify-center text-center">
            <span className="text-[10px] uppercase font-mono tracking-widest text-slate-450 font-medium">
              Estimated Remainder
            </span>
            <span className="text-sm font-semibold font-mono text-slate-200 mt-0.5">
              {calculateETA()}
            </span>
          </div>
        </div>

        {/* Live-Streaming Inference Logs Terminal */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <h3 className="text-xs font-bold text-slate-350 uppercase tracking-wider">
              Live Inferences Stream Log
            </h3>
            <input
              type="text"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Filter current stream logs..."
              className="px-3 py-1.5 frosted-input max-w-xs rounded-lg text-[11px] outline-none animate-pulse-subtle"
            />
          </div>

          <div className="bg-slate-950/80 border border-white/10 rounded-2xl overflow-hidden font-mono text-[11px] h-96 flex flex-col shadow-inner backdrop-blur-md">
            {/* Table Header inside Black Box */}
            <div className="bg-slate-950/40 px-4 py-2 text-slate-450 border-b border-white/5 font-bold flex text-left sticky top-0 uppercase tracking-widest text-[9px] select-none shrink-0">
              <div className="w-14">ID</div>
              <div className="w-24">Truth</div>
              <div className="w-24">Parsed</div>
              <div className="flex-1 px-2">Snippet Transcript Snippet</div>
              <div className="w-28 text-right">Latency</div>
            </div>

            {/* Log list stream */}
            <div className="flex-1 overflow-y-auto divide-y divide-white/5 p-1">
              {processedLogsFiltered.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-slate-500 h-full py-12 italic">
                  {isEvaluating
                    ? 'Inference queue starting up or current search matches zero logs...'
                    : 'System dashboard ready. Click evaluate above.'}
                </div>
              ) : (
                processedLogsFiltered.map((log) => {
                  const statusStyle = (status: string) => {
                    switch (status) {
                      case 'match':
                        return 'text-emerald-400 font-bold';
                      case 'mismatch':
                        return 'text-rose-450 font-bold';
                      case 'error':
                        return 'text-amber-400 font-bold animate-pulse';
                      default:
                        return 'text-slate-400';
                    }
                  };

                  const statusIcon = (status: string) => {
                    switch (status) {
                      case 'match':
                        return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
                      case 'mismatch':
                        return <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />;
                      case 'error':
                        return <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
                      default:
                        return null;
                    }
                  };

                  const parsedStyle = (pred: string) => {
                    switch (pred) {
                      case 'positive':
                        return 'text-emerald-300';
                      case 'negative':
                        return 'text-rose-300';
                      case 'neutral':
                        return 'text-amber-300';
                      default:
                        return 'text-red-400';
                    }
                  };

                  return (
                    <div
                      key={log.id}
                      className="px-3 py-2.5 hover:bg-white/5 text-slate-300 flex items-center transition-all group font-mono"
                    >
                      {/* ID cell */}
                      <div className="w-14 text-slate-500 font-semibold">
                        #{log.id.toString().padStart(3, '0')}
                      </div>

                      {/* Expected Cell */}
                      <div className="w-24 text-slate-400 select-all font-medium capitalize">
                        {log.groundTruth}
                      </div>

                      {/* Parsed Cell */}
                      <div className="w-24 flex items-center gap-1.5 select-all font-medium capitalize">
                        {statusIcon(log.status)}
                        <span className={`${parsedStyle(log.predictedParsed)}`}>
                          {log.predictedParsed === 'error' ? 'ERR' : log.predictedParsed}
                        </span>
                      </div>

                      {/* Snippet details cell */}
                      <div className="flex-1 px-2 text-slate-350 line-clamp-2 select-all break-words pr-4 border-l border-white/5 ml-1">
                        {log.snippet}
                        <div className="text-[10px] text-slate-500 group-hover:text-slate-400 mt-0.5 max-w-sm truncate">
                          Raw output: <code className="bg-slate-950/45 px-1 py-0.5 border border-white/5 rounded text-slate-205 font-mono">{log.predictedRaw}</code>
                        </div>
                      </div>

                      {/* Client metrics response latency cell */}
                      <div className="w-28 text-right text-[10px] text-slate-500 font-mono">
                        {log.latencyMs > 0 ? `${log.latencyMs} ms` : `pending...`}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
