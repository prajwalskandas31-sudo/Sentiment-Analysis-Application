import React, { useState, useRef } from 'react';
import { DatasetItem, SentimentLabel } from '../types';
import { Search, Filter, Edit2, Upload, AlertCircle, RefreshCw, Plus, Check, X, FileText, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

interface DatasetExplorerProps {
  dataset: DatasetItem[];
  onUpdateItem: (id: number, updated: Partial<DatasetItem>) => void;
  onUploadDataset: (newDataset: DatasetItem[]) => void;
  onResetDataset: () => void;
  onAddItem: (item: DatasetItem) => void;
  onDeleteItem: (id: number) => void;
  isExpanded: boolean;
  onToggleExpanded: () => void;
}

export default function DatasetExplorer({
  dataset,
  onUpdateItem,
  onUploadDataset,
  onResetDataset,
  onAddItem,
  onDeleteItem,
  isExpanded,
  onToggleExpanded,
}: DatasetExplorerProps) {
  const [search, setSearch] = useState('');
  const [filterLabel, setFilterLabel] = useState<SentimentLabel | 'all'>('all');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [editingLabel, setEditingLabel] = useState<SentimentLabel>('neutral');
  
  // Custom item adding state
  const [isAdding, setIsAdding] = useState(false);
  const [newSnippet, setNewSnippet] = useState('');
  const [newLabel, setNewLabel] = useState<SentimentLabel>('neutral');

  // Drag-and-drop feedback
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const startEditing = (item: DatasetItem) => {
    setEditingId(item.id);
    setEditingText(item.snippet);
    setEditingLabel(item.label);
  };

  const saveEdit = (id: number) => {
    onUpdateItem(id, {
      snippet: editingText,
      label: editingLabel,
    });
    setEditingId(null);
  };

  const submitNewItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSnippet.trim()) return;

    // Generate unique ID based on max existing + 1
    const maxId = dataset.reduce((max, item) => (item.id > max ? item.id : max), 0);
    onAddItem({
      id: maxId + 1,
      snippet: newSnippet.trim(),
      label: newLabel,
    });

    setNewSnippet('');
    setNewLabel('neutral');
    setIsAdding(false);
  };

  // Parsing CSV with quotes & escapings elegantly
  const parseCSVText = (text: string): DatasetItem[] => {
    const lines = text.split(/\r?\n/);
    const result: DatasetItem[] = [];
    let headerParsed = false;
    let fallbackId = 1;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Extremely simple state-machine or regex to split CSV line, considering commas inside quotes
      const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || [];
      const columns = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(col => {
        let clean = col.trim();
        if (clean.startsWith('"') && clean.endsWith('"')) {
          clean = clean.substring(1, clean.length - 1).replace(/""/g, '"');
        }
        return clean;
      });

      if (columns.length < 2) continue;

      // Skip CSV Header line if visible
      if (!headerParsed && (columns[0].toLowerCase() === 'id' || columns[1].toLowerCase() === 'snippet' || columns[1].toLowerCase().includes('text'))) {
        headerParsed = true;
        continue;
      }
      headerParsed = true;

      let id = parseInt(columns[0], 10);
      if (isNaN(id)) {
        id = fallbackId++;
      }

      let snippet = columns[1] || '';
      let rawLabel = (columns[2] || '').toLowerCase().trim();
      let label: SentimentLabel = 'neutral';
      if (rawLabel === 'positive' || rawLabel === 'pos') label = 'positive';
      if (rawLabel === 'negative' || rawLabel === 'neg') label = 'negative';

      if (snippet) {
        result.push({ id, snippet, label });
      }
    }
    return result;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      processUploadedFile(files[0]);
    }
  };

  const processUploadedFile = (file: File) => {
    setUploadError('');
    setSuccessMessage('');
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = parseCSVText(text);
        if (parsed.length === 0) {
          setUploadError('Invalid file: Could not parse any valid dataset snippet rows. Verify column positions.');
          setUploadedFileName('');
          return;
        }
        onUploadDataset(parsed);
        setUploadedFileName(file.name);
        setSuccessMessage(`Dataset uploaded successfully: "${file.name}" with ${parsed.length} rows.`);
      } catch (err: any) {
        setUploadError(`Failed to load file: ${err.message}`);
        setUploadedFileName('');
      }
    };
    reader.onerror = () => {
      setUploadError('Error reading uploaded CSV file.');
      setUploadedFileName('');
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  // Filtering list items
  const filteredItems = dataset.filter((item) => {
    const matchSearch = item.snippet.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filterLabel === 'all' || item.label === filterLabel;
    return matchSearch && matchFilter;
  });

  return (
    <div className="frosted-card rounded-2xl shadow-xl overflow-hidden" id="datasource-card">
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
          <FileText className="w-5 h-5 text-slate-400" />
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">Active Evaluation Dataset</h2>
            <p className="text-[11px] text-slate-400">
              Benchmark contains {dataset.length} labeled customer voice records
              {uploadedFileName && (
                <span className="text-emerald-400 ml-1.5 font-semibold">• Source: {uploadedFileName}</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setIsAdding(!isAdding)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold rounded-lg transition-colors border border-white/10"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Row
          </button>
          <button
            type="button"
            onClick={() => {
              onResetDataset();
              setUploadedFileName('');
              setSuccessMessage('');
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold rounded-lg hover:bg-blue-500/15 transition-colors"
            title="Reset dataset back to pristine preloaded 100 benchmark items"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Reset Preloaded Dataset
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-6 space-y-6">
        {/* CSV Ingestion Wizard (Drag and Drop / Click selector) */}
        <div
          onDragEnter={handleDrag}
          onDragOver={handleDrag}
          onDragLeave={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer flex flex-col items-center justify-center transition-all ${
            dragActive
              ? 'border-blue-500 bg-blue-500/10 scale-[1.01]'
              : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-blue-500/50'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <Upload className="w-8 h-8 text-blue-450 mb-3 animate-pulse" />
          <h3 className="text-xs font-bold text-slate-205">Drag & Drop Labeled CSV</h3>
          <p className="text-[11px] text-slate-400 mt-1 max-w-xs mx-auto">
            Or <span className="text-blue-400 font-semibold underline">browse hardware files</span>. Expected format: 3 columns (id, snippet, label as positive / neutral / negative).
          </p>
          {uploadError && (
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-red-400 bg-red-950/40 border border-red-900/30 px-3 py-1.5 rounded-lg">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
          {successMessage && (
            <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2 rounded-lg font-semibold">
              <Check className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{successMessage}</span>
            </div>
          )}
        </div>

        {/* Add Element Quick Form */}
        {isAdding && (
          <form onSubmit={submitNewItem} className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-slate-200">New Transcript Element</h3>
            <div className="space-y-2">
              <textarea
                value={newSnippet}
                onChange={(e) => setNewSnippet(e.target.value)}
                placeholder="Paste the transcription snippet here..."
                required
                className="w-full text-xs p-2.5 frosted-input rounded-lg leading-relaxed focus:ring-1 focus:ring-blue-500"
                rows={2}
              />
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-400">True Label:</span>
                  <div className="flex gap-1.5">
                    {(['positive', 'neutral', 'negative'] as SentimentLabel[]).map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setNewLabel(lbl)}
                        className={`px-3 py-1.5 rounded text-xs transition-colors font-medium capitalize ${
                          newLabel === lbl
                            ? lbl === 'positive'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 border font-semibold'
                              : lbl === 'negative'
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/30 border font-semibold'
                              : 'bg-amber-500/20 text-amber-305 border-amber-500/30 border font-semibold'
                            : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 self-end">
                  <button
                    type="button"
                    onClick={() => setIsAdding(false)}
                    className="px-3 py-1 text-xs text-slate-400 hover:text-slate-205 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow-md"
                  >
                    Add Record
                  </button>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Searching and Filter Controls */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search snippet keyword..."
              className="w-full frosted-input rounded-xl pl-10 pr-4 py-2 h-10 text-xs outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setFilterLabel('all')}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors font-medium ${
                  filterLabel === 'all'
                    ? 'bg-blue-600 text-white font-semibold shadow-lg shadow-blue-500/20'
                    : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                }`}
              >
                All Labels
              </button>
              <button
                type="button"
                onClick={() => setFilterLabel('positive')}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors font-medium border ${
                  filterLabel === 'positive'
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 font-semibold shadow-lg shadow-emerald-500/10'
                    : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                }`}
              >
                Positive
              </button>
              <button
                type="button"
                onClick={() => setFilterLabel('neutral')}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors font-medium border ${
                  filterLabel === 'neutral'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 font-semibold shadow-lg shadow-amber-500/10'
                    : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                }`}
              >
                Neutral
              </button>
              <button
                type="button"
                onClick={() => setFilterLabel('negative')}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors font-medium border ${
                  filterLabel === 'negative'
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/30 font-semibold shadow-lg shadow-rose-500/10'
                    : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                }`}
              >
                Negative
              </button>
            </div>
          </div>
        </div>

        {/* Dataset Table with Direct Inline edits */}
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 font-mono text-[10px] text-slate-400 uppercase tracking-widest">
                <th className="py-3 px-4 w-16 text-center">ID</th>
                <th className="py-3 px-4">Snippet Transcript Snippet</th>
                <th className="py-3 px-4 w-36">Ground Truth Label</th>
                <th className="py-3 px-4 w-32 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-xs text-slate-350">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400 italic">
                    No template matching items found matching search terms.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isEditing = editingId === item.id;
                  
                  // Label styling helpers
                  const labelStyle = (lbl: SentimentLabel) => {
                    switch (lbl) {
                      case 'positive':
                        return 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 text-[10px] font-bold px-2.5 py-0.5 rounded-full';
                      case 'negative':
                        return 'bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[10px] font-bold px-2.5 py-0.5 rounded-full';
                      case 'neutral':
                        return 'bg-amber-500/10 text-amber-300 border border-amber-500/20 text-[10px] font-bold px-2.5 py-0.5 rounded-full';
                      default:
                        return 'bg-white/5 text-slate-300 border border-white/10 text-[10px] font-bold px-2.5 py-0.5 rounded-full';
                    }
                  };

                  // Check if this item is a known dataset anomaly to highlight
                  // (Id 15, 59, 90 have fascinating label mismatches in initial ground truthCSV)
                  const isAnomaly = item.id === 15 || item.id === 59 || item.id === 90;

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-white/5 transition-colors ${
                        isAnomaly ? 'bg-blue-550/5 border-l-2 border-l-blue-400' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-450 text-center">
                        {item.id}
                      </td>
                      <td className="py-3.5 px-4 max-w-lg">
                        {isEditing ? (
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            className="w-full text-xs font-normal p-2.5 frosted-input rounded-lg outline-none leading-relaxed"
                            rows={2}
                          />
                        ) : (
                          <div className="flex flex-col gap-1">
                            <span className="font-medium text-slate-200 block">{item.snippet}</span>
                            {isAnomaly && (
                              <span className="text-[10px] text-blue-400 font-mono flex items-center gap-1 mt-1">
                                <AlertCircle className="w-3 h-3" />
                                Label Anomaly Alert: Verify sentiment ground truth compatibility!
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {isEditing ? (
                          <div className="flex flex-col gap-1.5">
                            {(['positive', 'neutral', 'negative'] as SentimentLabel[]).map((lbl) => (
                              <label key={lbl} className="inline-flex items-center gap-1.5 cursor-pointer text-slate-300">
                                <input
                                  type="radio"
                                  name={`edit-lbl-${item.id}`}
                                  checked={editingLabel === lbl}
                                  onChange={() => setEditingLabel(lbl)}
                                  className="accent-blue-500 text-[11px]"
                                />
                                <span className="capitalize">{lbl}</span>
                              </label>
                            ))}
                          </div>
                        ) : (
                          <span className={`${labelStyle(item.label)} capitalize`}>
                            {item.label}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isEditing ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(item.id)}
                              className="p-1 px-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/25 rounded transition-colors"
                              title="Save Changes"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="p-1 px-2.5 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 rounded transition-colors"
                              title="Cancel Edit"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditing(item)}
                              className="p-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-305 rounded transition-colors"
                              title="Edit text/label"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteItem(item.id)}
                              className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-450 border border-rose-500/20 rounded transition-colors"
                              title="Delete row"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
}
