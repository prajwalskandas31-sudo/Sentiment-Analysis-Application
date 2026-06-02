# LLM Sentiment Evaluator Benchmark Harness

An interactive, high-fidelity MLOps evaluation harness and visual workbench designed to benchmark LLM-based sentiment classifiers running on customer call transcript snippets. 

This full-stack application allows ML practitioners to evaluate and compare cloud-hosted Gemini model pipelines or local Ollama networks (such as `gemma4:e2b`) seamlessly on a classic 100-row transcripts dataset.

- **Sandbox Preview URL:** Built explicitly for React 18+ and Node.js custom express proxies on port 3000.
- **Preloaded Dataset:** Contains the full 100 human-labeled customer transcript records, complete with interesting real-world label noise (ID 15, 59, 90) to stress-test your evaluation models.

---

## 🚀 Quick Start Instructions

Follow these steps to run the benchmark evaluation harness locally on your machine.

### 1. Ingest Dependencies
Install the required packages in your local directory path:
```bash
npm install
```

### 2. Configure Environment Secrets
Create a `.env` file in your root workspace directory and declare your API keys:
```env
# Required for server-side Gemini API evaluations
GEMINI_API_KEY="your_actual_gemini_api_key_here"
```

### 3. Setup Local Ollama Model (e.g. gemma4:e2b)
If you have Ollama running locally, configure it to allow CORS browser requests so the interactive UI can access port `11434` directly:
- **macOS / Linux Command:**
  ```bash
  OLLAMA_ORIGINS="*" ollama serve
  ```
- **Windows (PowerShell) Command:**
  ```powershell
  $env:OLLAMA_ORIGINS="*" ; ollama serve
  ```
- **Download the model on your machine:**
  ```bash
  ollama run gemma4:e2b
  ```

### 4. Boot Dev Environment Server
Run the local server to mount both the custom Express API backend and the Vite static compiler in unison:
```bash
npm run dev
```
Navigate to `http://localhost:3000` to interact with the diagnostic suite!

---

## 🛠️ Key Architectural Decisions

### 1. High-Fidelity Simulation Sandbox
The harness incorporates a deterministically computed **Inference Simulator** which mimics authentic semantic predictions, realistic API latencies, and occasional unformatted conversational sentences inside the LLM outputs. This allows full interaction with precision gauges, confusion matrices, and failure tabulations immediately without configuring third-party secrets.

### 2. Double-Threat Ollama Pipe
Our connection manager handles Ollama through two distinct layers:
1. **Direct client browser sockets** to `localhost:11434` (extremely fast, requires `OLLAMA_ORIGINS` CORS configuration).
2. **Server proxy endpoints** (`/api/ollama/classify-proxy`) that relay the payload server-side if direct network access is restricted.

### 3. Throttled Worker Concurrency Queue
Running 100 sequential call transcripts can be slow, but triggering 100 HTTP requests simultaneously can trigger API rate limits or crash local CPU nodes running on Ollama. The orchestrator implements a **Throttled Concurrency Worker Queue**:
- **Serial Mode:** 1 job at a time. Ideal for real-time tracking.
- **Throttled Parallel worker mode:** Limits simultaneous connections to a customizable limit (default 5 workers), popping tasks from the stack consecutively. This strikes a perfect compromise between efficiency and stability.
- **Real-Time Control Flow:** Users can **Pause**, **Resume**, or **Abort** running evaluation threads actively without losing logs.

### 4. Resilient Heuristics Fallback Parsing
LLMs rarely return raw strings perfectly. If a model outputs punctuation (`positive!`) or wordy phrases (`"The snippet shows neutral sentiment"`), a naive evaluation check would fail. 
Our logic incorporates an advanced parser that:
- Normalizes textual casing and strips punctuation masks.
- Splits sentences and scans for categorical targets (`positive`, `neutral`, `negative`).
- Corrects format leakage to keep classification states green while flagging format errors in the diagnostic tab.

---

## 📊 Deep failure analysis (The ML Diagnostics)

An overall accuracy score is extremely shallow. This harness breaks fails down into three distinct areas:

1. **Dataset Label Noise (Human discrepancies):**
   - **ID 15:** `"I love that idea, let's do it."` is labeled **Negative** in the source dataset. The model correctly classifies this as **Positive**, but is penalized by naive metrics.
   - **ID 59:** `"We already have a vendor, we're not switching."` is labeled **Positive** in the source dataset. The model correctly classifies this as **Negative**.
   - *Fix:* Users can edit ground truth values directly in the **Dataset Master** spreadsheet tab and re-run benchmarks to observe immediate leaps in factual accuracy.
2. **Format & Parser Violations:** Log errors where the LLM spoke too wordily and couldn't match a standard keyword descriptor.
3. **True Cognitive Disagreements:** Disagreements on ambiguous boundary lines (e.g. customer stating *"I need to check with my manager first"*, which is classified neutral or hesitantly negative depending on model framing).

---

## 📈 Scalability Pipeline: Shifting from 100 to 10,000+ Items

If this application were scaled to 10,000+ customer call snippets, several architectural shifts would be implemented to prevent memory exhaustion, browser timeouts, or rate limits:

1. **Decouple the Run Loop (Server-Side Daemon Background Thread):**
   - The browser should not conduct the loop. Instead, the browser posts a single batch configuration task to a server broker.
   - The server triggers an asynchronous background pipeline worker using a persistent queue index (such as **Redis BullMQ**).
2. **Batch Chunking & Checkpoints:**
   - Divide 10k items into chunk sizes of 100-500.
   - Log checkpoint status in safe intervals so that if a node crashes at item 6,500, the pipeline can **Resume** exactly where it crashed without wasting api credits or repeating 6k inferences.
3. **Database Ledger Logging:**
   - Inferences should be streamed in real-time to a schema ledger (using **Firebase Firestore** or **PostgreSQL**) rather than kept in-memory.
4. **WebSocket Sync Hooks (Socket.IO):**
   - Client listens to logs through persistent WebSockets or Server-Sent Events (SSE) stream rather than raw React HTTP responses.
