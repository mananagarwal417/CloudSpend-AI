# CloudSpend-AI

An AI service where the user can upload a cloud service invoice and get cost optimization recommendations.

This repository contains a React + Vite frontend, a FastAPI backend that processes uploaded cloud billing files (CSV or PDF), and an AI service that uses Google Gemini (via langchain-google-genai) to produce cost-optimization recommendations. MongoDB is used to store analysis results. A docker-compose file is provided to run all services locally.

Table of contents
- About
- Architecture & Data Flow
- Components
- Installation & Quickstart
- Running with Docker Compose
- Environment Variables
- API Endpoints
- How the AI analysis works
- Development notes
- File structure
- License & Contact

## About
CloudSpend-AI analyzes cloud billing data to provide actionable recommendations such as right-sizing, identifying idle resources, storage optimization, and reserved instance / savings plan opportunities.

## Architecture & Data Flow

High-level components:
- Frontend: React + Vite (UI for uploading bills and viewing recommendations)
- Backend: FastAPI (handles uploads, background processing, and REST API)
- AI Service: LangChain + Google Gemini (analyze parsed billing data and return recommendations)
- Database: MongoDB (stores analysis metadata, status, and recommendations)

Data flow (step-by-step):

1. User uploads a billing file (CSV or PDF) via the frontend UI.
2. Frontend sends a multipart/form-data POST request to the backend `/upload` endpoint.
3. Backend writes the file to `uploads/` and inserts a `bill_analyses` document in MongoDB with status `processing`.
4. Backend schedules a background task to run `analyze_bill(file_path)`.
5. `analyze_bill` loads/parses the CSV or PDF (using CSVLoader or PyPDFLoader), concatenates rows/pages, truncates to a safe length, and sends the content to Google Gemini via the `langchain_google_genai.ChatGoogleGenerativeAI` client.
6. Gemini returns structured recommendations; backend stores them in MongoDB and updates the analysis document status to `completed` (or `failed` on error).
7. Frontend polls (or fetches) the `/analysis/{analysis_id}` endpoint to retrieve results and displays them to the user.

Simple ASCII flow:

User (browser)
  |
  | Upload file (POST /upload)
  v
Frontend (React + Vite)
  |
  | POST multipart ->
  v
Backend (FastAPI)
  - saves file to uploads/
  - creates DB record (processing)
  - background task -> analyze_bill()
      |
      v
  AI Service (LangChain -> Gemini)
      |
      v
  MongoDB (stores recommendations + status)
  |
  v
Frontend polls GET /analysis/{id} -> shows recommendations

## Components
- Frontend: frontend/ (Vite + React template)
- Backend: backend/
  - main.py: FastAPI app and CORS config
  - api/routes.py: upload & analysis endpoints and background processing
  - services/ai_service.py: loads files, calls Gemini via LangChain, and returns recommendations
  - requirements.txt: python dependencies
- Database: mongodb (configured in docker-compose)
- docker-compose.yml: brings up mongodb, backend, and frontend for local development

## Installation & Quickstart (local)

Prerequisites:
- Docker & Docker Compose (recommended), or Python 3.11+ and Node.js 18+
- Google AI Studio / Gemini API key (set GEMINI_API_KEY)

Run with Docker Compose (quickest):

1. Copy `.env.example` (or set environment variables) and set `GEMINI_API_KEY`.
2. Start services:

```bash
docker-compose up --build
```

This will expose:
- Backend: http://localhost:8000
- Frontend: http://localhost:5173

Run backend only (Python virtualenv):

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
# set env: export GEMINI_API_KEY=<your_key>
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Run frontend only:

```bash
cd frontend
# install dependencies (yarn or npm)
npm install
npm run dev
```

## Environment Variables
- GEMINI_API_KEY (required) — Google AI / Gemini API key
- GOOGLE_API_KEY — an alias used in docker-compose (set to GEMINI_API_KEY)
- DATABASE_URL — MongoDB connection string (e.g. mongodb://root:rootpassword@mongodb:27017/)
- VITE_API_URL — URL for frontend to call the backend (default: http://localhost:8000)

## API Endpoints
- POST /upload
  - multipart/form-data with `file` field
  - Response: { "message": "File uploaded successfully", "analysis_id": "<id>" }

- GET /analysis/{analysis_id}
  - Returns the analysis document from MongoDB (status, recommendations, filename, created_at)

Example upload with curl:

```bash
curl -F "file=@sample_aws_bill.csv" http://localhost:8000/upload
```

Example get analysis:

```bash
curl http://localhost:8000/analysis/<analysis_id>
```

## How the AI analysis works
- Files are parsed using langchain-community loaders: CSVLoader for CSV files, PyPDFLoader for PDFs.
- The loader returns pages/rows which are concatenated into a single text block.
- The text is truncated to ~30,000 characters to avoid exceeding model context limits.
- The concatenated text and a domain-focused prompt (asking for idle resources, right-sizing, savings plans, storage optimization, data transfer reduction, architecture improvements) are sent to Gemini via the `langchain_google_genai.ChatGoogleGenerativeAI` client.
- The model response is returned as plain text and stored under `recommendations` in MongoDB.

Notes & limitations:
- The project currently sends raw billing text directly to Gemini (no embeddings or structured ingestion). For large or complex bills consider pre-processing into structured tables, summarization, or using retrieval-augmented methods.
- Ensure your GEMINI_API_KEY is set and has sufficient quota.

## Development notes
- The backend processes uploads in background tasks and updates MongoDB status fields (`processing`, `completed`, `failed`).
- Logs are emitted using Python's logging module in `ai_service.py` to help debug issues with parsing or LLM calls.
- If you need more robust parsing, consider adding specialized parsers per cloud provider (AWS/GCP/Azure) or integrating CSV schema detection.

## File structure (selected)
```
/ (repo root)
├─ backend/
│  ├─ main.py
│  ├─ api/routes.py
│  ├─ services/ai_service.py
│  └─ requirements.txt
├─ frontend/
│  └─ README.md (Vite template)
├─ docker-compose.yml
└─ sample_aws_bill.csv
```

## License & Contact
This repository does not include a license file. Add a LICENSE if you plan to open-source it.

Author: mananagarwal417

---

If you'd like, I can commit this README.md to the repository root now. I can also:
- Add a LICENSE file (MIT/Apache/BSD) for you
- Improve the architecture diagram (SVG/mermaid) and include it in the README
- Add a sample .env.example file and instructions for secure key handling

Tell me which you'd like next and I will apply it.