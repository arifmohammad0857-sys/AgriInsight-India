"""
AgriInsight India - Standalone FastAPI Backend Server
Can be run independently on port 8000 (`uvicorn backend.app:app --reload`)
or invoked via the primary Express + Vite server (`server.ts`).
"""

from pathlib import Path
from typing import Any, Dict, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.analyzer import (
    compute_analytics,
    execute_hive_query,
    parse_and_clean_csv,
    parse_enrichment_csv,
    run_pig_simulation,
)

app = FastAPI(title="AgriInsight India API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parent.parent
DEMO_CSV_PATH = BASE_DIR / "big-data" / "sample_data" / "india_crop_production_demo.csv"
ENRICH_CSV_PATH = BASE_DIR / "big-data" / "sample_data" / "india_agri_context_demo.csv"


class AnalyzeRequest(BaseModel):
    csv: Optional[str] = None
    enrichmentCsv: Optional[str] = None
    columnMapping: Optional[Dict[str, str]] = None
    year: Optional[int] = None
    season: Optional[str] = None
    state: Optional[str] = None
    crop: Optional[str] = None


class HiveRequest(BaseModel):
    csv: Optional[str] = None
    columnMapping: Optional[Dict[str, str]] = None
    query: str


def _get_csv(csv_text: Optional[str]) -> str:
    if csv_text and csv_text.strip():
        return csv_text
    return DEMO_CSV_PATH.read_text(encoding="utf-8")


@app.get("/api/health")
def health() -> Dict[str, str]:
    return {"status": "ok", "engine": "FastAPI + Python 3"}


@app.post("/api/dataset/analyze")
def analyze(req: AnalyzeRequest) -> Dict[str, Any]:
    parsed = parse_and_clean_csv(_get_csv(req.csv), req.columnMapping)
    if not parsed.get("valid"):
        raise HTTPException(status_code=400, detail=parsed.get("error"))
    enrichment_txt = req.enrichmentCsv or (ENRICH_CSV_PATH.read_text(encoding="utf-8") if ENRICH_CSV_PATH.exists() else "")
    enrichment = parse_enrichment_csv(enrichment_txt)
    return {
        "valid": True,
        "analytics": compute_analytics(
            parsed["cleanedRows"],
            year_filter=req.year,
            season_filter=req.season,
            state_filter=req.state,
            crop_filter=req.crop,
            enrichment_records=enrichment.get("records"),
        ),
    }


@app.post("/api/pig/run")
def pig_simulate(req: AnalyzeRequest) -> Dict[str, Any]:
    return run_pig_simulation(_get_csv(req.csv), req.columnMapping)


@app.post("/api/hive/query")
def hive_query(req: HiveRequest) -> Dict[str, Any]:
    return execute_hive_query(_get_csv(req.csv), req.query, req.columnMapping)
