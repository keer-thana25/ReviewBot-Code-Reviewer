# ReviewBot — Verified Code Reviewer

A local code review tool that combines static analysis (Ruff + Bandit) with Gemini AI, and clearly labels every finding by how much evidence supports it.

---

## Architecture

```
Browser (React + Vite)
    │  REST/JSON over HTTP
    ▼
FastAPI backend (Python)
    ├── Auth router    ─── bcrypt + JWT
    ├── Reviews router ─── runs the agent pipeline
    └── Stats router   ─── aggregated counts

Agent Pipeline (app/agent.py)
    1. Validate      ─── size limits, syntax check (ast.parse)
    2. Analyze       ─── Ruff (bugs/style) + Bandit (security) on a temp file
    3. AI Review     ─── Gemini 1.5 Flash receives numbered code + tool results
    4. Verify        ─── Python cross-checks AI line numbers and quoted code
    5. Score         ─── 100 − Σ(severity weights), AI findings at half weight
    6. Save          ─── SQLite via SQLAlchemy (users, reviews, findings tables)
```

---

## Plain-language explanation of the agent pipeline

1. **Validate** — rejects empty code, files > 100 KB, and files > 500 lines. Uses Python's `ast.parse` to catch syntax errors before anything else runs.

2. **Static analysis** — writes the code to a temp file, runs Ruff and Bandit as subprocesses with JSON output, then immediately deletes the file. The code is **never executed, imported or eval'd**.

3. **AI review** — sends the numbered source code plus the Ruff/Bandit findings to Gemini, with a system prompt telling it to treat the code as untrusted data and return strict JSON. If Gemini is unavailable, the pipeline continues with the static results only.

4. **Verify** — Python code (not the AI) decides what gets labelled "Verified":
   - Anything from Ruff or Bandit is **Verified** by definition.
   - If the AI mentions the same line number, those insights are merged in.
   - Standalone AI findings are accepted as **AI suggestion** only if the line number is valid AND the AI correctly quoted the code on that line.
   - AI findings that cite the wrong line or wrong code are silently discarded.

5. **Score** — starts at 100 and deducts: critical −20, high −10, medium −5, low −2. AI-only suggestions count at half weight. Minimum score is 0.

6. **Save** — stores the review and all findings to SQLite. Each user can only read and delete their own reviews.

---

## Limitations

- The progress bar in the UI is an estimate — the backend is synchronous, so the actual step names are updated in the database but the UI advances on a timer.
- Gemini 1.5 Flash may occasionally return JSON that is slightly malformed; the pipeline catches parse errors and falls back to static results.
- Ruff and Bandit are Python-only. Code in other languages will fail the syntax check.
- No real-time streaming — the browser waits for the full pipeline to complete (typically 10–30 s with Gemini, < 2 s without).
- SQLite is single-file; not suitable for multi-user production but perfect for a local demo.

---

## Setup

### Prerequisites

- **Python 3.10+** (`python --version`)
- **Node.js 18+** (`node --version`)
- **npm** (`npm --version`)

### 1. Get a Gemini API key

1. Go to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Click **Create API key**
3. Copy the key — you'll add it to `backend/.env` below

The free tier supports `gemini-1.5-flash`.

### 2. Backend setup (Windows)

```powershell
cd backend

# Install Python dependencies
pip install -r requirements.txt

# Create .env from example
copy .env.example .env
# Then open .env and paste your Gemini API key after GEMINI_API_KEY=
notepad .env
```

### 3. Frontend setup

```powershell
cd frontend
npm install
```

---

## Running the app

Open **two** terminal windows.

**Terminal 1 — Backend:**
```powershell
cd backend
uvicorn main:app --reload --port 8000
```

**Terminal 2 — Frontend:**
```powershell
cd frontend
npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## Running the tests

```powershell
cd backend
python -m pytest tests/ -v
```

22 tests cover: signup, duplicate email, password validation, sign-in, JWT auth, access control (user A cannot read user B's reviews), and all verification logic edge cases.

---

## 3-minute demo script

**0:00 — Landing page**
Open `http://localhost:5173`. Show the hero, "How it works" section, and feature cards.

**0:30 — Sign up**
Click "Get Started". Fill in name, email, password. Show validation (try mismatched passwords). Submit and land on the dashboard.

**1:00 — Dashboard**
Point out the stats (all zeros). Click "New Review".

**1:10 — Load sample code**
Click "Load sample code". Explain the deliberate problems visible in the editor:
- `import json` — unused import
- `DB_PASSWORD = "supersecret123"` — hardcoded credential
- `eval(user_expression)` — executes arbitrary user input
- bare `except:` — catches everything

Click **Review Code** and show the progress steps animating.

**1:40 — Review result**
Walk through:
- The quality **score** (expect somewhere 40–70 depending on how many rules fire)
- The **summary** paragraph from Gemini
- The **Verified** badge (green) on the eval and password findings — these were caught by Bandit
- The **AI suggestion** badge (purple) on any additional observations
- Click a finding to expand the suggested fix
- Use the severity filter to show only Critical / High

**2:20 — History and delete**
Click "← Dashboard". Show the review appears in the list with score. Click the row to return. Click "Delete review" and confirm.

**2:40 — Sign out**
Click "Sign out". Confirm you're redirected to the landing page. Try navigating to `/home` directly — confirm redirect to sign-in.

**3:00 — Done**

---

## What you need to do yourself

1. **Add your Gemini API key** to `backend/.env` before the first run.
2. If you want a different AI model, change `GEMINI_MODEL` in `.env` (must be a free-tier model).
3. For a production deployment: replace SQLite with PostgreSQL, add HTTPS, and set a strong `SECRET_KEY`.
