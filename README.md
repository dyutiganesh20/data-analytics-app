# Data Analytics Studio

AI-powered data analytics app with schema detection, standardization, mapping, visualization, and trend analysis.

## Stack
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, Recharts
- **Backend**: FastAPI (Python), Pandas, Anthropic Claude API
- **AI**: Claude `claude-sonnet-4-6` for context detection, suggestions, and Q&A

---

## Setup

### 1. Backend

```bash
cd backend

# Create virtual environment
python -m venv .venv

# Activate (Windows PowerShell)
.\.venv\Scripts\Activate.ps1

# Install dependencies
pip install -r requirements.txt

# Create .env file
copy .env.example .env
# Then open .env and paste your Anthropic API key:
# ANTHROPIC_API_KEY=sk-ant-...

# Start the server
uvicorn main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Features

### Analysis Tab
- Upload Excel, CSV, JSON, SQL, TSV files (multiple at once)
- View schema for each file (columns, types, nulls, samples)
- AI-powered context detection (HR, Sales, Customer data, etc.) with confidence scores
- Data quality analysis: nulls, outliers, casing issues, whitespace
- Connector column detection for potential joins

### Standardize Tab
- AI suggestions for standardization issues (date formats, casing, etc.)
- Choose from suggested options or define your own (JSON format supported)
- Merge strategy: join on a key column or concatenate all files
- Preview the final merged/standardized table

### Mapping Tab
- Upload target table structure (JSON array of column names, CSV, or Excel)
- Or enter column names manually
- AI generates field mappings with confidence scores
- Accept, reject, or manually override any mapping

### Visualize Tab
- Auto-generates bar, line, area, and pie charts from the standardized table
- Switch chart types per chart on the fly

### Trends Tab
- AI trend analysis with observations and key insights
- Severity scoring (low / medium / high)
- Interactive Q&A: ask natural language questions about your data

---

## Project Structure

```
data-analytics-app/
├── backend/
│   ├── main.py              # FastAPI app entry
│   ├── session_store.py     # In-memory session management
│   ├── requirements.txt
│   ├── .env.example
│   ├── routers/             # API route handlers
│   │   ├── upload.py
│   │   ├── analysis.py
│   │   ├── standardize.py
│   │   ├── mapping.py
│   │   └── trends.py
│   ├── services/            # Business logic
│   │   ├── file_parser.py
│   │   ├── claude_client.py
│   │   ├── data_analyzer.py
│   │   └── standardizer.py
│   └── models/
│       └── schemas.py
└── frontend/
    ├── app/                 # Next.js app router
    ├── components/          # React components per tab
    └── lib/api.ts           # API client
```
