# AgriInsight India – Smart Crop Production Analysis of Indian States Using Apache Pig and Hive

A complete Big Data-based agricultural intelligence platform built for B.Tech academic evaluation. **AgriInsight India** processes Indian agricultural production data through **Apache Hadoop (HDFS)**, **Apache Pig**, and **Apache Hive** to deliver state performance scoring, crop productivity efficiency, seasonal analysis, historical risk & stability, crop diversification indices (HHI & Shannon), an interactive India state map, and automated statistical insights.

---

## 1. Project Overview

Agricultural planning in India requires understanding multi-year crop output across diverse agro-climatic states, districts, and seasons. **AgriInsight India** demonstrates an end-to-end Big Data ETL and analytical warehousing workflow paired with an interactive React + TypeScript intelligence dashboard.

---

## 2. Problem Statement

Raw state and district crop production datasets present recurring engineering and analytical challenges:
- Missing cultivated area or production records and absent yield columns
- Duplicate state-district-year tuples across reporting cycles
- Difficulty quantifying crop dependency, historical volatility, and state-level agricultural efficiency
- Need to compare seasonal output (`Kharif`, `Rabi`, `Zaid`, `Whole Year`) alongside environmental context

---

## 3. Objectives

1. Ingest agricultural CSV datasets into **HDFS** and execute reproducible cleaning pipelines in **Apache Pig**.
2. Create structured external and managed warehouse tables in **Apache Hive** and run **HiveQL** analytical queries.
3. Compute normalized **State Agricultural Performance Indices**, **Herfindahl-Hirschman Concentration (HHI)**, **Shannon Diversity Index**, and **Coefficient of Variation (CV%)** stability classifications.
4. Provide an interactive **India Agriculture Map**, **Automated Statistical Insight Engine**, CSV upload with **Configurable Column Mapping**, and **Printable Reports**.
5. Strictly separate **Demo Mode** (Python-simulated local execution on clearly labeled sample data) from **Real Big Data Mode** (live Hadoop cluster integration).

---

## 4. Features (8 Core Modules + Data & Reporting)

1. **National Agriculture Overview**: 8 KPIs, Big Data architecture diagram, global dataset filters, state/crop/seasonal/historical/scatter charts, automated statistical insights, and optional agricultural context comparison (rainfall, irrigation, soil, temperature).
2. **State Agricultural Performance**: State selector, district horizontal bar chart, top 5 crops, historical trends, and normalized 0–100 **State Performance Index** (Production 35%, Yield 30%, Growth 20%, Diversity 15%) with explicit academic disclaimer.
3. **Crop Productivity Analysis**: Crop selector, top producing states, low-yielding districts, historical changes, and **Area vs. Yield vs. Production Growth** comparison.
4. **Seasonal Agriculture Analysis**: Kharif, Rabi, Zaid, and Whole Year production shares, major seasonal crops, state-wise seasonal tables, and multi-year seasonal trends.
5. **Agricultural Risk & Stability**: Year-over-year growth, Standard Deviation, Coefficient of Variation (`CV%`), consecutive declining years, and `Stable` / `Moderately Variable` / `Highly Variable` classification.
6. **Crop Diversification Analysis**: Production shares, HHI, Shannon Diversity Index, significant crops count, and State × Crop Concentration Heatmap.
7. **India Agriculture Map**: Interactive SVG choropleth map with authentic state boundaries, crop & year selectors, intensity scale, clickable states, and detail panel.
8. **Apache Pig & Hive Big Data Lab**: Live Pig ETL simulation covering 7 `.pig` scripts, Hive schema viewer, interactive HiveQL editor with 8 analytical presets, query history, and HDFS/Hadoop CLI commands.
9. **Dataset Management & Enrichment**: CSV upload, configurable column mapping, missing/duplicate audit, cleaned CSV download, and optional context enrichment CSV upload.
10. **Reports & Export**: 6 standardized printable & CSV-exportable academic reports.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Lucide React, Recharts |
| **Backend & Analytics** | Python 3 (`backend/analyzer.py`, `sqlite3`, FastAPI `backend/app.py`), Node.js Express (`server.ts`) |
| **Big Data** | Apache Hadoop (HDFS), Apache Pig (Pig Latin), Apache Hive (HiveQL) |

---

## 6. System Architecture

```text
Agricultural CSV (+ Optional Context Enrichment CSV)
        │
        ▼
  HDFS (/user/hadoop/crop_analysis/input/)
        │
        ▼
  Apache Pig ETL (7 scripts: load, clean, state, crop, seasonal, stability, diversification)
        │
        ▼
  Cleaned & Aggregated Data (/user/hadoop/crop_analysis/processed/)
        │
        ▼
  Apache Hive Data Warehouse (agri_analytics.crop_production + 8 HiveQL analytical queries)
        │
        ▼
  Modular REST APIs (Express + Python Statistical Engine)
        │
        ▼
  AgriInsight India React + Recharts Intelligence Dashboard
```

---

## 7. Dataset Sources & Data Schema

### Primary Crop Production Schema
- `State` (STRING) — Indian State / UT name
- `District` (STRING) — District name
- `Crop_Year` (INT) — Harvest year
- `Season` (STRING) — `Kharif`, `Rabi`, `Zaid`, `Whole Year`, etc.
- `Crop` (STRING) — Crop name (`Rice`, `Wheat`, `Maize`, `Cotton`, `Sugarcane`, `Pulses`, `Oilseeds`, `Millets`)
- `Area` (DOUBLE) — Cultivated area in Hectares
- `Production` (DOUBLE) — Total production in Tonnes
- `Yield` (DOUBLE, optional) — Tonnes per Hectare (auto-calculated as `Production / Area` when omitted and units are compatible)

### Optional Enrichment Schema (`india_agri_context_demo.csv`)
- `State`, `Crop_Year`, `Annual_Rainfall_mm`, `Irrigation_Coverage_Pct`, `Dominant_Soil_Type`, `Avg_Temp_C`

> **Sample Data Disclaimer**: Bundled datasets in `big-data/sample_data/` are explicitly labeled **DEMO DATA** in the application and include representative duplicate and missing-value rows to verify Apache Pig cleaning.

---

## 8. Pig Processing Methodology (`/big-data/pig/`)

1. `load_data.pig`: Loads raw CSV data from HDFS using `CSVExcelStorage` skipping header rows.
2. `clean_data.pig`: Trims fields, applies `FILTER` to discard null/non-positive `Area` or `Production`, applies `DISTINCT` for duplicate removal, and recomputes missing `Yield`.
3. `state_analysis.pig`: `GROUP BY State` to aggregate district counts, crop counts, total area, total production, and weighted yield.
4. `crop_analysis.pig`: `GROUP BY Crop` to calculate producing states, output totals, average yield, and peak yield.
5. `seasonal_analysis.pig`: `GROUP BY (Season, Crop)` for Kharif/Rabi/Zaid/Whole Year distributions.
6. `production_stability.pig`: Groups `(Crop, Crop_Year)` annual totals to compute multi-year mean, min, and max bounds.
7. `diversification_analysis.pig`: Joins state-crop totals with state totals to compute crop share percentages for HHI and Shannon diversity.

---

## 9. Hive Analysis Methodology (`/big-data/hive/`)

- `create_tables.hql`: Creates `agri_analytics` database, `crop_production_raw` external table, `crop_production` cleaned table, and ORC summary tables.
- Analytical Queries: `top_states.hql`, `crop_analysis.hql`, `state_analysis.hql`, `yearly_trends.hql`, `seasonal_analysis.hql`, `district_rankings.hql`, `diversification_analysis.hql`, and `production_stability.hql`.

---

## 10. Installation Instructions

```bash
# 1. Install JavaScript dependencies
npm install

# 2. Start the full-stack application on port 3000 (Express + Vite + Python Engine)
npm run dev

# 3. Optional: Run standalone FastAPI Python server on port 8000
pip install -r backend/requirements.txt
uvicorn backend.app:app --reload --port 8000
```

---

## 11. Execution Commands (Hadoop / Pig / Hive)

```bash
# Upload data to HDFS
hdfs dfs -mkdir -p /user/hadoop/crop_analysis/{input,staging,processed,output}
hdfs dfs -put -f big-data/sample_data/india_crop_production_demo.csv /user/hadoop/crop_analysis/input/india_crop_production.csv

# Execute Pig scripts
pig -x mapreduce big-data/pig/load_data.pig
pig -x mapreduce big-data/pig/clean_data.pig
pig -x mapreduce big-data/pig/state_analysis.pig
pig -x mapreduce big-data/pig/crop_analysis.pig
pig -x mapreduce big-data/pig/seasonal_analysis.pig
pig -x mapreduce big-data/pig/production_stability.pig
pig -x mapreduce big-data/pig/diversification_analysis.pig

# Execute HiveQL scripts
hive -f big-data/hive/create_tables.hql
hive -f big-data/hive/top_states.hql
hive -f big-data/hive/diversification_analysis.hql

# Or run full pipeline script
bash big-data/commands/run_pipeline.sh
```

---

## 12. Demo Mode vs. Real Big Data Mode

- **Demo Mode**: Works immediately with zero Hadoop setup. Uses Python (`backend/analyzer.py` + `sqlite3`) to simulate Pig ETL and execute HiveQL queries on the bundled demo dataset or uploaded CSVs. Simulated steps are clearly labeled in the UI.
- **Real Big Data Mode**: Switch to **Big Data** in the sidebar and configure your WebHDFS NameNode URL and HiveServer2/WebHCat endpoint in **Hadoop Config**. The server probes real CLI binaries (`hdfs`, `pig`, `hive`, `beeline`) and endpoints, reporting exact connection errors if no cluster is active.

---

## 13. Limitations & Future Scope

- **Limitations**: The bundled demo dataset represents illustrative sample records rather than official Ministry of Agriculture census totals; the State Performance Index is an academic composite metric; historical variability metrics (`CV%`) do not forecast weather or future crop failure.
- **Future Scope**: Direct Spark/PySpark execution adapter, automated Oozie/Airflow workflow scheduling, and integration with live IMD rainfall and soil health APIs.
