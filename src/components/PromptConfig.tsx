import React, { useState } from 'react';
import { EvalConfig, DEFAULT_PROMPT } from '../types';
import { Play, Settings2, Info, Cpu, Eye, Code, Terminal, Sparkles, ChevronDown, ChevronRight } from 'lucide-react';

interface PromptConfigProps {
  config: EvalConfig;
  onChange: (config: EvalConfig) => void;
  datasetSize: number;
  onStartEval: () => void;
  isEvaluating: boolean;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

export default function PromptConfig({
  config,
  onChange,
  datasetSize,
  onStartEval,
  isEvaluating,
  isExpanded,
  onToggleExpanded,
}: PromptConfigProps) {
  const [showOllamaHelp, setShowOllamaHelp] = useState(false);
  const [previewPrompt, setPreviewPrompt] = useState(false);

  const updateField = (field: keyof EvalConfig, value: any) => {
    onChange({ ...config, [field]: value });
  };

  const sampleCount = () => {
    if (config.sampleSize === 'custom') return config.customSampleSize;
    return parseInt(config.sampleSize, 10);
  };

  const sampleSizeDescription = () => {
    const count = sampleCount();
    return `Will evaluate ${Math.min(count, datasetSize)} of ${datasetSize} available records.`;
  };

  const mockSnippet = "I already have a vendor, we're not switching.";
  const renderedPreview = config.promptTemplate.replace('{{snippet}}', mockSnippet);

  return (
    <div className="frosted-card rounded-2xl shadow-xl overflow-hidden pointer-events-auto" id="prompt-config-panel">
      <div 
        onClick={onToggleExpanded}
        className="border-b border-white/10 px-6 py-4 flex items-center justify-between bg-white/5 cursor-pointer hover:bg-white/[0.08] transition-colors select-none"
      >
        <div className="flex items-center gap-2.5">
          {isExpanded ? (
            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          )}
          <Settings2 className="w-5 h-5 text-gray-400" />
          <h2 className="text-sm font-semibold tracking-tight text-white">Benchmark Settings</h2>
        </div>
        <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
          <span className="text-[11px] font-mono bg-white/5 text-slate-300 border border-white/10 px-2.5 py-1 rounded-md">
            v1.2.4
          </span>
        </div>
      </div>

      {isExpanded && (
        <div className="p-6 space-y-6">
        {/* Model and Backend Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Inference Provider
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onChange({
                    ...config,
                    backend: 'simulator',
                    modelName: 'Gemma 4 (Mock Simulator)',
                  });
                }}
                className={`py-2 px-3 text-xs font-medium rounded-lg border transition-all text-center flex flex-col items-center justify-center gap-1 ${
                  config.backend === 'simulator'
                    ? 'border-blue-500/80 bg-blue-500/15 text-blue-300 font-semibold shadow-lg shadow-blue-500/10'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Cpu className="w-4 h-4" />
                Simulator
              </button>
              <button
                type="button"
                className={`py-2 px-3 text-xs font-medium rounded-lg border transition-all text-center flex flex-col items-center justify-center gap-1 ${
                  config.backend === 'gemini'
                    ? 'border-blue-500/80 bg-blue-500/15 text-blue-300 font-semibold shadow-lg shadow-blue-500/10'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
                onClick={() => {
                  onChange({
                    ...config,
                    backend: 'gemini',
                    modelName: 'gemini-3.5-flash',
                  });
                }}
              >
                <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                Gemini API
              </button>
              <button
                type="button"
                onClick={() => {
                  onChange({
                    ...config,
                    backend: 'ollama',
                    modelName: 'gemma4:e2b',
                  });
                }}
                className={`py-2 px-3 text-xs font-medium rounded-lg border transition-all text-center flex flex-col items-center justify-center gap-1 ${
                  config.backend === 'ollama'
                    ? 'border-blue-500/80 bg-blue-500/15 text-blue-300 font-semibold shadow-lg shadow-blue-500/10'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <Terminal className="w-4 h-4" />
                Local Ollama
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Model Name / Identifier
            </label>
            {config.backend === 'simulator' && (
              <input
                type="text"
                disabled
                value="Gemma 4 Emulator (Deterministic + Label Noise)"
                className="w-full bg-white/5 border border-white/10 text-xs text-slate-400 rounded-lg px-3 py-2 h-10 outline-none cursor-not-allowed"
              />
            )}
            {config.backend === 'gemini' && (
              <select
                value={config.modelName}
                onChange={(e) => updateField('modelName', e.target.value)}
                className="w-full frosted-input text-xs rounded-lg px-3 py-2 h-10 outline-none"
              >
                <option value="gemini-3.5-flash" className="bg-slate-900 text-slate-200">gemini-3.5-flash (Fast & Cost-Efficient)</option>
                <option value="gemini-3.1-pro-preview" className="bg-slate-900 text-slate-200">gemini-3.1-pro-preview (Highly Rational)</option>
              </select>
            )}
            {config.backend === 'ollama' && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={config.modelName}
                  onChange={(e) => updateField('modelName', e.target.value)}
                  placeholder="e.g. gemma4:e2b"
                  className="flex-1 frosted-input text-xs rounded-lg px-3 py-2 h-10 outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowOllamaHelp(!showOllamaHelp)}
                  className="px-2.5 frosted-btn-secondary h-10 rounded-lg flex items-center justify-center transition-colors"
                  title="Show Ollama config guidelines"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Ollama Advanced Server Settings & Help Guide */}
        {config.backend === 'ollama' && (
          <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <span className="text-xs font-semibold text-slate-300 min-w-[120px]">Ollama Host URL:</span>
              <input
                type="text"
                value={config.ollamaUrl}
                onChange={(e) => updateField('ollamaUrl', e.target.value)}
                placeholder="http://localhost:11434"
                className="flex-1 frosted-input text-xs text-mono rounded-lg px-3 py-1.5 outline-none"
              />
            </div>

            {showOllamaHelp && (
              <div className="text-xs text-slate-300 space-y-2 border-t border-white/10 pt-3 font-sans">
                <p className="font-semibold text-blue-400">How to Benchmark local gemma4:e2b/Ollama:</p>
                <p>Because the applet runs in the sandboxed browser, it attempts to directly connect to Ollama on your local machine.</p>
                <p className="font-semibold text-slate-300">1. Configure CORS policies in Ollama (Required):</p>
                <p>By default, Ollama blocks browser requests. Start your local Ollama server with CORS enabled using these commands:</p>
                <div className="bg-slate-950 text-emerald-400 p-2.5 border border-white/5 rounded-md font-mono text-[11px] select-all space-y-1">
                  <div># On macOS:</div>
                  <div>OLLAMA_ORIGINS="*" ollama serve</div>
                  <div># On Windows (in PowerShell):</div>
                  <div>$env:OLLAMA_ORIGINS="*" ; ollama serve</div>
                </div>
                <p className="font-semibold text-slate-300">2. Verify model download:</p>
                <p>Ensure <code className="bg-white/10 px-1 py-0.5 rounded font-mono text-[11px] text-blue-300">{config.modelName}</code> is installed locally on your terminal:</p>
                <div className="bg-slate-950 border border-white/5 text-emerald-400 p-2.5 rounded-md font-mono text-[11px] select-all">
                  ollama run {config.modelName}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Prompt Template Editing */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider">
              Classifier Prompt Template
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewPrompt(!previewPrompt)}
                className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1 transition-all"
              >
                {previewPrompt ? (
                  <>
                    <Code className="w-3 h-3" /> Edit Prompt
                  </>
                ) : (
                  <>
                    <Eye className="w-3 h-3" /> Preview Rendered
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => updateField('promptTemplate', DEFAULT_PROMPT)}
                className="text-[11px] text-slate-400 hover:text-slate-200 font-medium transition-all"
                title="Reset to default prompt"
              >
                Reset Default
              </button>
            </div>
          </div>

          {previewPrompt ? (
            <div className="w-full bg-slate-950 text-slate-350 font-mono text-xs rounded-lg p-3.5 border border-white/10 h-32 overflow-y-auto whitespace-pre-wrap leading-relaxed select-none">
              {renderedPreview}
            </div>
          ) : (
            <div className="relative">
              <textarea
                value={config.promptTemplate}
                onChange={(e) => updateField('promptTemplate', e.target.value)}
                className="w-full frosted-input text-xs font-mono rounded-lg px-3 py-2.5 h-32 outline-none leading-relaxed"
                placeholder="Enter prompt... Use {{snippet}} as the anchor variable"
              />
              <div className="absolute bottom-2.5 right-2.5 text-[9px] font-mono text-slate-400 bg-white/5 border border-white/10 px-1.5 py-0.5 rounded-sm">
                Placeholder: {"{{snippet}}"}
              </div>
            </div>
          )}
        </div>

        {/* Parameter Tuning Control */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Sample Size Limit
            </label>
            <select
              value={config.sampleSize}
              onChange={(e) => {
                const val = e.target.value as any;
                updateField('sampleSize', val);
              }}
              className="w-full frosted-input text-xs rounded-lg px-3 py-2 h-10 outline-none"
            >
              <option value="10" className="bg-slate-900 text-slate-200">First 10 records (Fast)</option>
              <option value="25" className="bg-slate-900 text-slate-200">First 25 records</option>
              <option value="50" className="bg-slate-900 text-slate-200">First 50 records</option>
              <option value="100" className="bg-slate-900 text-slate-200">Full Dataset (100 rows)</option>
              <option value="custom" className="bg-slate-900 text-slate-200">Custom count...</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Sample Count Value
            </label>
            <input
              type="number"
              min="1"
              max={datasetSize}
              disabled={config.sampleSize !== 'custom'}
              value={config.sampleSize === 'custom' ? config.customSampleSize : sampleCount()}
              onChange={(e) => {
                const count = Math.max(1, Math.min(datasetSize, parseInt(e.target.value, 10) || 1));
                updateField('customSampleSize', count);
              }}
              className="w-full frosted-input disabled:opacity-50 disabled:text-slate-500 disabled:cursor-not-allowed text-xs rounded-lg px-3 py-2 h-10 outline-none font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Temperature
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0.0"
                max="1.0"
                step="0.1"
                value={config.temperature}
                onChange={(e) => updateField('temperature', parseFloat(e.target.value))}
                className="w-full accent-blue-500 h-1.5 bg-white/10 rounded-lg cursor-pointer"
              />
              <span className="text-xs font-mono font-medium text-slate-300 w-8 text-right">
                {config.temperature.toFixed(1)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Artificial Delay</span>
              <span className="text-[10px] text-slate-500 normal-case">(throttle)</span>
            </label>
            <select
              value={config.delayMs}
              onChange={(e) => updateField('delayMs', parseInt(e.target.value, 10))}
              className="w-full frosted-input text-xs rounded-lg px-3 py-2 h-10 outline-none"
            >
              <option value="0" className="bg-slate-900 text-slate-200">0ms (Maximum Speed)</option>
              <option value="100" className="bg-slate-900 text-slate-200">100ms</option>
              <option value="500" className="bg-slate-900 text-slate-200">500ms</option>
              <option value="1000" className="bg-slate-900 text-slate-200">1000ms</option>
            </select>
          </div>
        </div>

        {/* Coarse Concurrency Mode Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Concurrency Execution Mode
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateField('concurrency', 'serial')}
                className={`flex-1 py-1.5 px-3 border text-xs rounded-lg transition-colors font-medium ${
                  config.concurrency === 'serial'
                    ? 'border-blue-500/80 bg-blue-500/15 text-blue-300'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Serial (1 at a time)
              </button>
              <button
                type="button"
                onClick={() => updateField('concurrency', 'parallel')}
                className={`flex-1 py-1.5 px-3 border text-xs rounded-lg transition-colors font-medium ${
                  config.concurrency === 'parallel'
                    ? 'border-blue-500/80 bg-blue-500/15 text-blue-300'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                Parallel (Simultaneous)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">
              Throttle Concurrency Limit
            </label>
            <select
              value={config.maxConcurrency}
              disabled={config.concurrency === 'serial'}
              onChange={(e) => updateField('maxConcurrency', parseInt(e.target.value, 10))}
              className="w-full frosted-input text-xs rounded-lg px-3 py-2 h-10 outline-none disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <option value="2" className="bg-slate-900 text-slate-200">2 parallel requests</option>
              <option value="5" className="bg-slate-900 text-slate-200">5 parallel requests</option>
              <option value="10" className="bg-slate-900 text-slate-200">10 parallel requests</option>
              <option value="25" className="bg-slate-900 text-slate-200">25 parallel requests (Fastest)</option>
            </select>
          </div>
        </div>

        {/* Run Evaluation Hero CTA */}
        <div className="pt-5 border-t border-white/10 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            <span className="font-medium text-slate-300">Execution plan: </span>
            {sampleSizeDescription()}{' '}
            <span className="ml-1 text-[11px] bg-white/5 border border-white/10 text-slate-200 px-2 py-0.5 rounded font-mono">
              {config.concurrency === 'serial' ? 'Serial Mode' : `Parallel (Cap: ${config.maxConcurrency})`}
            </span>
          </div>

          <button
            type="button"
            disabled={isEvaluating}
            onClick={onStartEval}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-semibold shadow-md transition-all ${
              isEvaluating
                ? 'bg-slate-850 border border-white/5 text-slate-500 cursor-not-allowed uppercase tracking-wider'
                : 'frosted-btn-primary hover:scale-[1.01] active:scale-[0.98]'
            }`}
          >
            <Play className="w-4 h-4 fill-white" />
            {isEvaluating ? 'Evaluating...' : 'Start Execution Run'}
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
