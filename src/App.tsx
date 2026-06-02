import React, { useState, useEffect, useRef } from 'react';
import { DatasetItem, EvalConfig, EvalResultItem, TrialRun, SentimentLabel } from './types';
import { defaultDataset } from './data/dataset';
import { parseLLMSentiment, createTrialRun } from './utils/metrics';

// Import subcomponents
import PromptConfig from './components/PromptConfig';
import DatasetExplorer from './components/DatasetExplorer';
import LiveRunMonitor from './components/LiveRunMonitor';
import MetricsDashboard from './components/MetricsDashboard';
import FailAnalysis from './components/FailAnalysis';
import RunComparator from './components/RunComparator';

import { Sparkles, BarChart2, AlertCircle, FileText, Scale, Database, RefreshCw, Layers, ChevronDown, ChevronRight } from 'lucide-react';

export default function App() {
  // --- Global Application States ---
  const [dataset, setDataset] = useState<DatasetItem[]>([]);
  const [history, setHistory] = useState<TrialRun[]>([]);
  const [activeTrial, setActiveTrial] = useState<TrialRun | null>(null);
  
  // Tab navigator: 'results' (overall KPI dashboard), 'fails' (mistakes details)
  const [activeTab, setActiveTab] = useState<'results' | 'fails'>('results');

  // Interactive panel expansion states
  const [isConfigExpanded, setIsConfigExpanded] = useState(true);
  const [isReportExpanded, setIsReportExpanded] = useState(true);
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);
  const [isDatasetExpanded, setIsDatasetExpanded] = useState(false);

  // Active run parameters state
  const [config, setConfig] = useState<EvalConfig>({
    backend: 'simulator',
    modelName: 'Gemma 4 (Mock Simulator)',
    ollamaUrl: 'http://localhost:11434',
    promptTemplate: `Analyze the sentiment of the following customer call transcript snippet.
Return exactly one of these three words: positive, neutral, or negative. 
Do not write any other text, explanation, or punctuation.

Snippet: "{{snippet}}"`,
    concurrency: 'parallel',
    maxConcurrency: 5,
    sampleSize: '100',
    customSampleSize: 100,
    temperature: 0.1,
    delayMs: 0,
  });

  // Active live evaluations state
  const [currentRunItems, setCurrentRunItems] = useState<EvalResultItem[]>([]);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  // References for multi-thread loop flow control to prevent closure leaks
  const isPausedRef = useRef(false);
  const isAbortedRef = useRef(false);

  // Load initial settings and runs on mount
  useEffect(() => {
    // Load dataset (checks localStorage for custom edits/uploads, fallback to hardcoded default)
    const storedData = localStorage.getItem('eval_dataset_v1');
    if (storedData) {
      try {
        setDataset(JSON.parse(storedData));
      } catch {
        setDataset([...defaultDataset]);
      }
    } else {
      setDataset([...defaultDataset]);
    }

    // Load trial histories
    const storedHistory = localStorage.getItem('eval_runs_history_v1');
    if (storedHistory) {
      try {
        const loadedHistory: TrialRun[] = JSON.parse(storedHistory);
        setHistory(loadedHistory);
        if (loadedHistory.length > 0) {
          setActiveTrial(loadedHistory[0]);
        }
      } catch (e) {
        console.error('Failed to load history', e);
      }
    }
  }, []);

  // --- Actions ---

  // Update a single dataset row (Edit label/text)
  const handleUpdateDatasetItem = (id: number, updatedFields: Partial<DatasetItem>) => {
    const nextData = dataset.map((item) => {
      if (item.id === id) {
        return { ...item, ...updatedFields };
      }
      return item;
    });
    setDataset(nextData);
    localStorage.setItem('eval_dataset_v1', JSON.stringify(nextData));
  };

  // Upload full uploaded CSV dataset
  const handleUploadNewDataset = (newDataset: DatasetItem[]) => {
    setDataset(newDataset);
    localStorage.setItem('eval_dataset_v1', JSON.stringify(newDataset));
    
    // Auto sync custom sample count to avoid boundaries error
    if (config.sampleSize === 'custom' && config.customSampleSize > newDataset.length) {
      setConfig({ ...config, customSampleSize: newDataset.length });
    }
  };

  // Ingest manual Row
  const handleAddRowToDataset = (item: DatasetItem) => {
    const nextData = [...dataset, item];
    setDataset(nextData);
    localStorage.setItem('eval_dataset_v1', JSON.stringify(nextData));
  };

  // Delete Row
  const handleDeleteRowFromDataset = (id: number) => {
    const nextData = dataset.filter(item => item.id !== id);
    setDataset(nextData);
    localStorage.setItem('eval_dataset_v1', JSON.stringify(nextData));
  };

  // Reset back to preloaded pristine dataset template
  const handleResetDataset = () => {
    setDataset([...defaultDataset]);
    localStorage.setItem('eval_dataset_v1', JSON.stringify(defaultDataset));
  };

  // Pause / Resume run
  const handlePauseToggle = () => {
    const nextPause = !isPaused;
    setIsPaused(nextPause);
    isPausedRef.current = nextPause;
  };

  // Cancel evaluation
  const handleAbortRun = () => {
    isAbortedRef.current = true;
  };

  // Wipe run comparator history
  const handleClearHistory = () => {
    if (window.confirm('Are you absolute certain you want to clear your full benchmarking historical runs record?')) {
      setHistory([]);
      setActiveTrial(null);
      localStorage.removeItem('eval_runs_history_v1');
    }
  };

  // Delete single trial
  const handleDeleteRunFromHistory = (id: string) => {
    const nextHistory = history.filter(run => run.id !== id);
    setHistory(nextHistory);
    localStorage.setItem('eval_runs_history_v1', JSON.stringify(nextHistory));
    
    if (activeTrial?.id === id) {
      setActiveTrial(nextHistory.length > 0 ? nextHistory[0] : null);
    }
  };

  // Orchestrator loop
  const handleStartEvaluation = async () => {
    if (dataset.length === 0) {
      alert('The active evaluation dataset is empty! Add row or reset preloaded dataset.');
      return;
    }

    // Optimise spacing by collapsing settings and datasets to focus on live execution
    setIsConfigExpanded(false);
    setIsReportExpanded(true);
    setIsDatasetExpanded(false);

    setIsEvaluating(true);
    setIsPaused(false);
    isPausedRef.current = false;
    isAbortedRef.current = false;
    setCurrentRunItems([]);
    setElapsedMs(0);

    const totalSampleCount = config.sampleSize === 'custom' 
      ? Math.min(config.customSampleSize, dataset.length) 
      : Math.min(parseInt(config.sampleSize, 10), dataset.length);

    const itemsToProcess = dataset.slice(0, totalSampleCount);
    const resultsList: EvalResultItem[] = [];
    const evaluationStartTime = Date.now();

    // Timer elapsed tracking loop
    const timeInterval = setInterval(() => {
      if (!isPausedRef.current && !isAbortedRef.current) {
        setElapsedMs(Date.now() - evaluationStartTime);
      }
    }, 100);

    // Deep processing callback per item
    const processItem = async (item: DatasetItem): Promise<EvalResultItem> => {
      const itemStartTime = Date.now();
      let rawResponse = '';
      let errorStr = '';

      // Applying artificial throttle delay if requested
      if (config.delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, config.delayMs));
      }

      try {
        if (config.backend === 'simulator') {
          // Simulated high-fidelity heuristics with minor random format variance & authentic latencies
          await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 200));

          const normalizedSnippet = item.snippet.toLowerCase();
          let predicted: SentimentLabel = 'neutral';

          const positivePhrases = ['appreciate', 'perfect', 'leaning yes', 'happy', 'fantastic', 'great', 'sold', 'looking forward', 'glad', 'wonderful', 'onboard', 'works perfectly', 'excellent', 'love'];
          const negativePhrases = ['no thanks', 'remove me', 'stop', 'pitch', 'absurd', 'wasting both', 'budget', 'sorry', 'business', 'don\'t', 'switching'];

          // Inducing known label noise discrepancies inside simulator so user discovers MLOps diagnostics!
          if (item.id === 15) {
            predicted = 'positive'; // labeled Negative but clearly Positive
          } else if (item.id === 59) {
            predicted = 'negative'; // labeled Positive but clearly Negative
          } else if (item.id === 90) {
            predicted = 'neutral'; // labeled Negative but clearly neutral/curious
          } else {
            const hasNeg = negativePhrases.some(phrase => normalizedSnippet.includes(phrase));
            const hasPos = positivePhrases.some(phrase => normalizedSnippet.includes(phrase));

            if (hasNeg) {
              predicted = 'negative';
            } else if (hasPos) {
              predicted = 'positive';
            } else {
              predicted = 'neutral';
            }
          }

          // Induce arbitrary 6% conversational structure outputs to demonstrate Format fallback parser
          if (Math.random() < 0.06) {
            rawResponse = `The customer call seems ${predicted}.`;
          } else {
            rawResponse = predicted;
          }
        } else if (config.backend === 'gemini') {
          const res = await fetch('/api/gemini/classify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              snippet: item.snippet,
              promptTemplate: config.promptTemplate,
              modelName: config.modelName,
              temperature: config.temperature,
            }),
          });

          if (!res.ok) {
            const errBody = await res.json();
            throw new Error(errBody.error || `Server returned error statusCode ${res.status}`);
          }

          const resData = await res.json();
          rawResponse = resData.rawText;
        } else {
          // Ollama Local/Remote connector
          try {
            const endpoint = `${config.ollamaUrl.replace(/\/$/, '')}/api/generate`;
            const renderedPrompt = config.promptTemplate.replace('{{snippet}}', item.snippet);

            // Attempt direct browser fetch (Requires OLLAMA_ORIGINS="*" configured)
            const ollamaRes = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                model: config.modelName,
                prompt: renderedPrompt,
                stream: false,
                options: {
                  temperature: config.temperature,
                },
              }),
            });

            if (!ollamaRes.ok) {
              throw new Error(`Ollama direct endpoint returned status: ${ollamaRes.status}`);
            }

            const ollamaData = await ollamaRes.json();
            rawResponse = ollamaData.response || '';
          } catch (directErr: any) {
            console.warn('Ollama direct connection failed or got CORS. Falling back to backend CORS server proxy...', directErr);
            // Fallback: Proxy server-side (Will succeed if the URL is a public ngrok or endpoint)
            const fallbackRes = await fetch('/api/ollama/classify-proxy', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                snippet: item.snippet,
                promptTemplate: config.promptTemplate,
                modelName: config.modelName,
                ollamaUrl: config.ollamaUrl,
                temperature: config.temperature,
              }),
            });

            if (!fallbackRes.ok) {
              const proxyErr = await fallbackRes.json();
              throw new Error(`Direct call blocked (CORS issue?). Secure proxy server also failed: ${proxyErr.error}`);
            }

            const proxyData = await fallbackRes.json();
            rawResponse = proxyData.rawText;
          }
        }
      } catch (err: any) {
        errorStr = err.message || 'Execution exception';
        rawResponse = 'ERROR';
      }

      const predictedParsed = errorStr ? 'error' : parseLLMSentiment(rawResponse);
      const latencyMs = Date.now() - itemStartTime;

      let status: 'match' | 'mismatch' | 'error' = 'mismatch';
      if (errorStr || predictedParsed === 'error') {
        status = 'error';
      } else if (predictedParsed === item.label) {
        status = 'match';
      }

      return {
        id: item.id,
        snippet: item.snippet,
        groundTruth: item.label,
        predictedRaw: rawResponse,
        predictedParsed,
        status,
        latencyMs,
        timestamp: new Date().toISOString(),
        ...(errorStr && { errorMessage: errorStr }),
      };
    };

    // --- Execution Speed Engines: Serial vs. throttled workers queue ---
    if (config.concurrency === 'serial') {
      for (const item of itemsToProcess) {
        // Paused loop thread trap
        while (isPausedRef.current && !isAbortedRef.current) {
          await new Promise((resolve) => setTimeout(resolve, 150));
        }

        if (isAbortedRef.current) break;

        const resItem = await processItem(item);
        resultsList.push(resItem);
        setCurrentRunItems([...resultsList]);
      }
    } else {
      // Parallel concurrency queue workers model
      const taskQueue = [...itemsToProcess];
      const concurrencyLimit = Math.min(config.maxConcurrency, taskQueue.length);

      const runWorkerThread = async () => {
        while (taskQueue.length > 0 && !isAbortedRef.current) {
          // Paused thread check
          while (isPausedRef.current && !isAbortedRef.current) {
            await new Promise((resolve) => setTimeout(resolve, 150));
          }

          if (isAbortedRef.current) break;

          const nextTask = taskQueue.shift();
          if (!nextTask) break;

          const resItem = await processItem(nextTask);
          resultsList.push(resItem);

          // Force state ordering so visual layout lists elements in logical numeric sequence
          const sorted = [...resultsList].sort((a, b) => a.id - b.id);
          setCurrentRunItems(sorted);
        }
      };

      // Launch parallel threads
      const employeePool = Array(concurrencyLimit).fill(null).map(() => runWorkerThread());
      await Promise.all(employeePool);
    }

    // Clean tracking structures
    clearInterval(timeInterval);
    setIsEvaluating(false);

    // Save final report run if results were fetched successfully
    if (resultsList.length > 0) {
      const finalOrdered = [...resultsList].sort((a, b) => a.id - b.id);
      const backendLabel = config.backend === 'gemini' ? 'Gemini 3.5' : config.backend === 'ollama' ? `Ollama` : 'Simulator';
      const promptTitle = `${backendLabel} [${config.modelName}] Run #${history.length + 1}`;
      
      const newRun = createTrialRun(
        `run-${Date.now()}`,
        promptTitle,
        config,
        finalOrdered,
        Date.now() - evaluationStartTime
      );

      const updatedHistory = [newRun, ...history];
      setHistory(updatedHistory);
      setActiveTrial(newRun);
      localStorage.setItem('eval_runs_history_v1', JSON.stringify(updatedHistory));
      
      // Auto-redirect to the visual overall report tab
      setActiveTab('results');
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 p-4 sm:p-6 lg:p-8 font-sans relative overflow-x-hidden">
      {/* Frosted ambient glow elements */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[45%] h-[45%] bg-blue-600/15 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[55%] h-[55%] bg-indigo-600/15 rounded-full blur-[150px]"></div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6 relative z-10">
        
        {/* --- Header Display Section --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-xl" id="app-hero-header">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 bg-blue-400 rounded-full animate-pulse"></span>
              <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Sentiment Classifier Evaluation Harness <span className="text-slate-400 font-light text-sm">v1.2.4</span>
              </h1>
            </div>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Design, test, and benchmark LLM-based sentiment classifiers. Track metrics across local Ollama instances (e.g. <code className="bg-white/10 px-1 py-0.5 rounded font-mono text-[11px] text-blue-300">gemma4:e2b</code>) or server-hosted Gemini endpoints. Mitigate label noise, evaluate prompt variants, and inspect diagnostic performance matrices.
            </p>
          </div>

          {/* Connected state badge */}
          <div className="flex items-center gap-3 self-start md:self-center font-mono">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
            </span>
            <span className="text-[11px] text-slate-300 font-bold bg-white/5 border border-white/10 px-3 py-1.5 rounded-full uppercase tracking-wider">
              Sandboxed Dev Server Online
            </span>
          </div>
        </div>

        {/* --- Setup Config Matrix --- */}
        <div className="grid grid-cols-1 gap-6">
          <PromptConfig
            config={config}
            onChange={setConfig}
            datasetSize={dataset.length}
            onStartEval={handleStartEvaluation}
            isEvaluating={isEvaluating}
            isExpanded={isConfigExpanded}
            onToggleExpanded={() => setIsConfigExpanded(!isConfigExpanded)}
          />
        </div>

        {/* --- Live Monitored Execution State (Only visible if evaluating or has active stream content) --- */}
        {(isEvaluating || currentRunItems.length > 0) && (
          <LiveRunMonitor
            currentRunItems={currentRunItems}
            totalSampleCount={config.sampleSize === 'custom' ? config.customSampleSize : parseInt(config.sampleSize)}
            isEvaluating={isEvaluating}
            isPaused={isPaused}
            onPauseToggle={handlePauseToggle}
            onAbort={handleAbortRun}
            elapsedMs={elapsedMs}
          />
        )}

        {/* --- Collapsible Active Evaluation Report Section --- */}
        {activeTrial && (
          <div className="frosted-card rounded-2xl shadow-xl overflow-hidden border border-white/10" id="report-outer-panel">
            <div 
              onClick={() => setIsReportExpanded(!isReportExpanded)}
              className="border-b border-white/10 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/5 cursor-pointer hover:bg-white/[0.08] transition-colors select-none"
            >
              <div className="flex items-center gap-3">
                {isReportExpanded ? (
                  <ChevronDown className="w-5 h-5 text-blue-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-5 h-5 text-blue-400 shrink-0" />
                )}
                <BarChart2 className="w-5 h-5 text-blue-400" />
                <div>
                  <h2 className="text-sm font-semibold text-white tracking-tight">Active Evaluation Report & Diagnostics</h2>
                  <p className="text-[11px] text-slate-400">Inspect performance charts, confusion matrices, and model mistakes</p>
                </div>
              </div>

              {/* Active Trial Name Indicator Badge */}
              <div className="text-[11px] font-mono font-bold text-slate-300 bg-[#1e293b]/60 border border-white/10 px-3 py-1.5 rounded-lg flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                Viewing: {activeTrial.name} ({activeTrial.results.length} samples)
              </div>
            </div>

            {isReportExpanded && (
              <div className="p-6 space-y-6">
                {/* Visual Tab Selector ribbon */}
                <div className="flex flex-wrap gap-1.5 border-b border-white/10 pb-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('results')}
                    className={`py-2 px-4 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeTab === 'results'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <BarChart2 className="w-4 h-4" />
                    Overall KPI Metrics
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('fails')}
                    className={`py-2 px-4 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeTab === 'fails'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                        : 'text-slate-400 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4" />
                    Mistakes Diagnostic Explorer
                  </button>
                </div>

                {/* Tab Component Render */}
                <div>
                  {activeTab === 'results' ? (
                    <MetricsDashboard run={activeTrial} />
                  ) : (
                    <FailAnalysis run={activeTrial} />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- Collapsible comparisons history panel --- */}
        {history.length > 0 && (
          <RunComparator
            history={history}
            onClearHistory={handleClearHistory}
            onDeleteRunFromHistory={handleDeleteRunFromHistory}
            isExpanded={isHistoryExpanded}
            onToggleExpanded={() => setIsHistoryExpanded(!isHistoryExpanded)}
          />
        )}

        {/* --- Collapsible dataset manager panel --- */}
        <DatasetExplorer
          dataset={dataset}
          onUpdateItem={handleUpdateDatasetItem}
          onUploadDataset={handleUploadNewDataset}
          onResetDataset={handleResetDataset}
          onAddItem={handleAddRowToDataset}
          onDeleteItem={handleDeleteRowFromDataset}
          isExpanded={isDatasetExpanded}
          onToggleExpanded={() => setIsDatasetExpanded(!isDatasetExpanded)}
        />

      </div>
    </div>
  );
}
