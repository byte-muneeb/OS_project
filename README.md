# OS Process Lifecycle Simulator

Deployment link: os-process-simulation.vercel.app

An interactive simulator for CPU scheduling and the process lifecycle. The
**backend** (Python + FastAPI) runs the scheduling algorithms and returns a
full event timeline; the **frontend** (Next.js + React) replays that timeline
as an animated, step-by-step visualization.

Supported algorithms: FCFS, SJF, LJF, Priority, Round Robin, and Multi-Level
Queue (preemptive and non-preemptive where applicable), with job / long-term /
short-term / medium-term scheduling, I/O handling, and memory management.

---

## Prerequisites

- **Python 3.11+**
- **Node.js 18+** (includes `npm`)

---

## How to run

You need **two terminals** — one for the backend, one for the frontend.

### 1. Backend (port 8000)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
source .venv/bin/activate

python -m pip install -r requirements.txt
python run.py
```

The API is now serving at `http://127.0.0.1:8000`.

### 2. Frontend (port 3000)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

> The frontend proxies `/api/*` to the backend on port 8000, so start the
> backend first.

---

## Using it

1. Choose a scheduling algorithm and edit the process table (arrival, burst,
   priority, I/O, etc.).
2. Set the **replay step duration** — a slider scrollable from `100 ms` to
   `3 s`, with quick presets. This controls how long each simulation tick takes
   during the animation.
3. Run the simulation and use the playback controls (play / pause / scrub /
   step-duration) to watch the process lifecycle unfold.
