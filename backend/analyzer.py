#!/usr/bin/env python3
"""
AgriInsight India - Python Analytics Engine
Modular data processing, statistical intelligence, Pig ETL simulation,
and SQLite-backed HiveQL execution engine.
"""

import csv
import io
import json
import math
import re
import sqlite3
import sys
import time
from collections import defaultdict
from typing import Any, Dict, List, Optional, Tuple


REQUIRED_BASE_COLUMNS = [
    "State",
    "District",
    "Crop_Year",
    "Season",
    "Crop",
    "Area",
    "Production",
]


def _normalize_header(h: str) -> str:
    return re.sub(r"[^a-z0-9_]", "", h.strip().lower().replace(" ", "_"))


def _match_columns(
    headers: List[str], custom_mapping: Optional[Dict[str, str]] = None
) -> Tuple[Dict[str, str], List[str]]:
    norm_to_orig = {_normalize_header(h): h for h in headers}
    orig_set = set(headers)
    aliases = {
        "State": ["state", "state_name", "statename"],
        "District": ["district", "district_name", "districtname"],
        "Crop_Year": ["crop_year", "year", "cropyear"],
        "Season": ["season", "crop_season"],
        "Crop": ["crop", "crop_name", "cropname"],
        "Area": ["area", "area_ha", "cultivated_area", "area_hectares"],
        "Production": ["production", "production_tonnes", "prod"],
        "Yield": ["yield", "yield_tonnes_per_ha", "productivity"],
    }
    mapping: Dict[str, str] = {}
    missing_cols: List[str] = []

    for canonical, candidates in aliases.items():
        if custom_mapping and canonical in custom_mapping and custom_mapping[canonical] in orig_set:
            mapping[canonical] = custom_mapping[canonical]
            continue

        found = None
        for c in candidates:
            if c in norm_to_orig:
                found = norm_to_orig[c]
                break
        if found:
            mapping[canonical] = found
        elif canonical in REQUIRED_BASE_COLUMNS:
            missing_cols.append(canonical)

    return mapping, missing_cols


def _parse_float(val: Any) -> Optional[float]:
    if val is None:
        return None
    s = str(val).strip().replace(",", "")
    if s == "" or s.lower() in {"na", "n/a", "null", "none", "nan", "-"}:
        return None
    try:
        num = float(s)
        if num != num:
            return None
        return num
    except ValueError:
        return None


def _parse_int(val: Any) -> Optional[int]:
    f = _parse_float(val)
    if f is None:
        return None
    return int(round(f))


def parse_and_clean_csv(
    csv_text: str, custom_mapping: Optional[Dict[str, str]] = None
) -> Dict[str, Any]:
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    if not reader.fieldnames:
        return {"valid": False, "error": "CSV file is empty or missing a header row."}

    headers = [h.strip() for h in reader.fieldnames if h is not None]
    col_map, missing_cols = _match_columns(headers, custom_mapping)
    if missing_cols:
        return {
            "valid": False,
            "error": (
                f"Missing required column(s): {', '.join(missing_cols)}. "
                "Use the Column Mapper in Dataset Management or provide headers: "
                "State, District, Crop_Year, Season, Crop, Area, Production (Yield optional)."
            ),
            "headers": headers,
        }

    has_yield_col = "Yield" in col_map
    raw_rows: List[Dict[str, Any]] = []
    missing_by_col: Dict[str, int] = {k: 0 for k in [*REQUIRED_BASE_COLUMNS, "Yield"]}
    invalid_row_count = 0
    seen_tuples = set()
    duplicate_count = 0
    cleaned_rows: List[Dict[str, Any]] = []
    yield_computed_count = 0

    for idx, row in enumerate(reader, start=1):
        state = (row.get(col_map["State"]) or "").strip()
        district = (row.get(col_map["District"]) or "").strip()
        year = _parse_int(row.get(col_map["Crop_Year"]))
        season = (row.get(col_map["Season"]) or "").strip()
        crop = (row.get(col_map["Crop"]) or "").strip()
        area = _parse_float(row.get(col_map["Area"]))
        production = _parse_float(row.get(col_map["Production"]))
        yield_val = _parse_float(row.get(col_map["Yield"])) if has_yield_col else None

        if not state:
            missing_by_col["State"] += 1
        if not district:
            missing_by_col["District"] += 1
        if year is None:
            missing_by_col["Crop_Year"] += 1
        if not season:
            missing_by_col["Season"] += 1
        if not crop:
            missing_by_col["Crop"] += 1
        if area is None:
            missing_by_col["Area"] += 1
        if production is None:
            missing_by_col["Production"] += 1
        if has_yield_col and yield_val is None:
            missing_by_col["Yield"] += 1

        raw_rows.append({
            "row_num": idx,
            "State": state,
            "District": district,
            "Crop_Year": year,
            "Season": season,
            "Crop": crop,
            "Area": area,
            "Production": production,
            "Yield": yield_val,
        })

        if (
            not state
            or not district
            or year is None
            or year < 1950
            or not crop
            or area is None
            or area <= 0
            or production is None
            or production < 0
        ):
            invalid_row_count += 1
            continue

        norm_season = season if season else "Whole Year"
        if yield_val is None or yield_val <= 0:
            computed_yield = round(production / area, 4) if area > 0 else 0.0
            yield_computed_count += 1
        else:
            computed_yield = round(yield_val, 4)

        dedup_key = (
            state.lower(),
            district.lower(),
            year,
            norm_season.lower(),
            crop.lower(),
            round(area, 4),
            round(production, 4),
        )
        if dedup_key in seen_tuples:
            duplicate_count += 1
            continue
        seen_tuples.add(dedup_key)

        cleaned_rows.append({
            "State": state,
            "District": district,
            "Crop_Year": year,
            "Season": norm_season,
            "Crop": crop,
            "Area": round(area, 2),
            "Production": round(production, 2),
            "Yield": computed_yield,
        })

    return {
        "valid": True,
        "headers": headers,
        "columnMapping": col_map,
        "hasYieldColumn": has_yield_col,
        "yieldComputedCount": yield_computed_count,
        "rawRowCount": len(raw_rows),
        "cleanedRowCount": len(cleaned_rows),
        "invalidRowCount": invalid_row_count,
        "duplicateCount": duplicate_count,
        "missingByColumn": missing_by_col,
        "rawPreview": raw_rows[:25],
        "cleanedRows": cleaned_rows,
    }


def parse_enrichment_csv(csv_text: str) -> Dict[str, Any]:
    """Parse optional agricultural context CSV (rainfall, irrigation, soil, temp)."""
    if not csv_text or not csv_text.strip():
        return {"available": False, "records": []}
    reader = csv.DictReader(io.StringIO(csv_text.strip()))
    if not reader.fieldnames:
        return {"available": False, "records": []}
    rows = []
    for r in reader:
        norm = {_normalize_header(k): v for k, v in r.items() if k}
        state = (norm.get("state") or norm.get("state_name") or "").strip()
        if not state:
            continue
        rows.append({
            "State": state,
            "Crop_Year": _parse_int(norm.get("crop_year") or norm.get("year")),
            "Annual_Rainfall_mm": _parse_float(norm.get("annual_rainfall_mm") or norm.get("rainfall_mm") or norm.get("rainfall")),
            "Irrigation_Coverage_Pct": _parse_float(norm.get("irrigation_coverage_pct") or norm.get("irrigation_pct") or norm.get("irrigation")),
            "Dominant_Soil_Type": (norm.get("dominant_soil_type") or norm.get("soil_type") or norm.get("soil") or "").strip(),
            "Avg_Temp_C": _parse_float(norm.get("avg_temp_c") or norm.get("temperature_c") or norm.get("temperature")),
        })
    return {"available": len(rows) > 0, "records": rows}


def _min_max_score(val: float, min_v: float, max_v: float) -> float:
    if max_v <= min_v:
        return 50.0
    return round(((val - min_v) / (max_v - min_v)) * 100.0, 1)


def _compute_growth_pct(series_by_year: Dict[int, float]) -> Optional[float]:
    if len(series_by_year) < 2:
        return None
    years = sorted(series_by_year.keys())
    first_val = series_by_year[years[0]]
    last_val = series_by_year[years[-1]]
    if first_val <= 0:
        return None
    return round(((last_val - first_val) / first_val) * 100.0, 2)


def _compute_stability_metrics(name: str, series_by_year: Dict[int, float]) -> Dict[str, Any]:
    years = sorted(series_by_year.keys())
    values = [series_by_year[y] for y in years]
    n = len(values)
    if n == 0:
        return {}
    mean_val = sum(values) / n
    if n >= 2:
        variance = sum((v - mean_val) ** 2 for v in values) / (n - 1)
        std_dev = math.sqrt(variance)
        cv = (std_dev / mean_val) * 100.0 if mean_val > 0 else 0.0
    else:
        std_dev = 0.0
        cv = 0.0

    yoy_rates = []
    consec_declines = 0
    max_consec_declines = 0
    for i in range(1, n):
        prev_v = values[i - 1]
        cur_v = values[i]
        yoy = ((cur_v - prev_v) / prev_v) * 100.0 if prev_v > 0 else 0.0
        yoy_rates.append({"year": years[i], "yoyPct": round(yoy, 2), "production": round(cur_v, 2)})
        if cur_v < prev_v:
            consec_declines += 1
            if consec_declines > max_consec_declines:
                max_consec_declines = consec_declines
        else:
            consec_declines = 0

    if n < 2:
        stability_class = "Insufficient History"
    elif cv < 15.0:
        stability_class = "Stable"
    elif cv < 30.0:
        stability_class = "Moderately Variable"
    else:
        stability_class = "Highly Variable"

    return {
        "name": name,
        "yearsObserved": n,
        "meanProduction": round(mean_val, 2),
        "stdDev": round(std_dev, 2),
        "cvPercent": round(cv, 2),
        "minProduction": round(min(values), 2),
        "maxProduction": round(max(values), 2),
        "overallGrowthPct": _compute_growth_pct(series_by_year),
        "maxConsecutiveDeclines": max_consec_declines,
        "classification": stability_class,
        "yearlySeries": [{"year": y, "production": round(series_by_year[y], 2)} for y in years],
        "yoyRates": yoy_rates,
    }


def compute_analytics(
    cleaned_rows: List[Dict[str, Any]],
    year_filter: Optional[int] = None,
    season_filter: Optional[str] = None,
    state_filter: Optional[str] = None,
    crop_filter: Optional[str] = None,
    enrichment_records: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    all_states = sorted({r["State"] for r in cleaned_rows})
    all_crops = sorted({r["Crop"] for r in cleaned_rows})
    all_years = sorted({r["Crop_Year"] for r in cleaned_rows})
    all_seasons = sorted({r["Season"] for r in cleaned_rows})

    filtered = [
        r
        for r in cleaned_rows
        if (year_filter is None or r["Crop_Year"] == year_filter)
        and (not season_filter or season_filter == "All" or r["Season"] == season_filter)
        and (not state_filter or state_filter == "All" or r["State"] == state_filter)
        and (not crop_filter or crop_filter == "All" or r["Crop"] == crop_filter)
    ]

    total_production = sum(r["Production"] for r in filtered)
    total_area = sum(r["Area"] for r in filtered)
    states_set = {r["State"] for r in filtered}
    districts_set = {(r["State"], r["District"]) for r in filtered}
    crops_set = {r["Crop"] for r in filtered}
    avg_yield = round(total_production / total_area, 2) if total_area > 0 else 0.0

    # State Aggregation & State-Year / State-Crop tracking
    state_agg: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {
            "state": "",
            "districts": set(),
            "crops": set(),
            "area": 0.0,
            "production": 0.0,
            "records": 0,
            "byYear": defaultdict(float),
            "byYearArea": defaultdict(float),
            "byCrop": defaultdict(float),
        }
    )
    for r in filtered:
        s = state_agg[r["State"]]
        s["state"] = r["State"]
        s["districts"].add(r["District"])
        s["crops"].add(r["Crop"])
        s["area"] += r["Area"]
        s["production"] += r["Production"]
        s["records"] += 1
        s["byYear"][r["Crop_Year"]] += r["Production"]
        s["byYearArea"][r["Crop_Year"]] += r["Area"]
        s["byCrop"][r["Crop"]] += r["Production"]

    state_summary = []
    for s in state_agg.values():
        area = round(s["area"], 2)
        prod = round(s["production"], 2)
        prod_growth = _compute_growth_pct(s["byYear"])
        area_growth = _compute_growth_pct(s["byYearArea"])

        # Shannon Diversity & HHI for this state
        hhi = 0.0
        shannon = 0.0
        sig_crops = 0
        top_crop_name = "N/A"
        top_crop_share = 0.0
        if prod > 0:
            crop_shares = []
            for c_name, c_prod in s["byCrop"].items():
                share = c_prod / prod
                crop_shares.append((c_name, share))
                hhi += share * share
                if share > 0:
                    shannon -= share * math.log(share)
                if share >= 0.05:
                    sig_crops += 1
            crop_shares.sort(key=lambda x: x[1], reverse=True)
            if crop_shares:
                top_crop_name = crop_shares[0][0]
                top_crop_share = round(crop_shares[0][1] * 100.0, 1)

        state_summary.append({
            "state": s["state"],
            "districtCount": len(s["districts"]),
            "cropCount": len(s["crops"]),
            "totalArea": area,
            "totalProduction": prod,
            "avgYield": round(prod / area, 2) if area > 0 else 0.0,
            "records": s["records"],
            "productionGrowthPct": prod_growth,
            "areaGrowthPct": area_growth,
            "hhi": round(hhi * 10000, 1),
            "shannonIndex": round(shannon, 3),
            "significantCrops": sig_crops,
            "topCrop": top_crop_name,
            "topCropSharePct": top_crop_share,
        })
    state_summary.sort(key=lambda x: x["totalProduction"], reverse=True)

    # State Agricultural Performance Index (Normalized 0-100 across active states)
    if state_summary:
        min_p = min(s["totalProduction"] for s in state_summary)
        max_p = max(s["totalProduction"] for s in state_summary)
        min_y = min(s["avgYield"] for s in state_summary)
        max_y = max(s["avgYield"] for s in state_summary)
        growth_vals = [s["productionGrowthPct"] if s["productionGrowthPct"] is not None else 0.0 for s in state_summary]
        min_g, max_g = min(growth_vals), max(growth_vals)
        min_d = min(s["shannonIndex"] for s in state_summary)
        max_d = max(s["shannonIndex"] for s in state_summary)

        for s in state_summary:
            p_score = _min_max_score(s["totalProduction"], min_p, max_p)
            y_score = _min_max_score(s["avgYield"], min_y, max_y)
            g_val = s["productionGrowthPct"] if s["productionGrowthPct"] is not None else 0.0
            g_score = _min_max_score(g_val, min_g, max_g) if max_g > min_g else 50.0
            d_score = _min_max_score(s["shannonIndex"], min_d, max_d) if max_d > min_d else 50.0
            composite = round(0.35 * p_score + 0.30 * y_score + 0.20 * g_score + 0.15 * d_score, 1)
            s["performanceIndex"] = {
                "overall": composite,
                "productionScore": p_score,
                "yieldScore": y_score,
                "growthScore": g_score,
                "diversityScore": d_score,
            }

    # Crop Aggregation + Growth + Stability
    crop_agg: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {
            "crop": "",
            "states": set(),
            "area": 0.0,
            "production": 0.0,
            "records": 0,
            "byYear": defaultdict(float),
            "byYearArea": defaultdict(float),
        }
    )
    for r in filtered:
        c = crop_agg[r["Crop"]]
        c["crop"] = r["Crop"]
        c["states"].add(r["State"])
        c["area"] += r["Area"]
        c["production"] += r["Production"]
        c["records"] += 1
        c["byYear"][r["Crop_Year"]] += r["Production"]
        c["byYearArea"][r["Crop_Year"]] += r["Area"]

    crop_summary = []
    crop_stability = []
    for c in crop_agg.values():
        area = round(c["area"], 2)
        prod = round(c["production"], 2)
        prod_growth = _compute_growth_pct(c["byYear"])
        area_growth = _compute_growth_pct(c["byYearArea"])

        # Compute yield growth comparing earliest vs latest year
        years_c = sorted(c["byYear"].keys())
        yield_growth = None
        if len(years_c) >= 2:
            y0, y1 = years_c[0], years_c[-1]
            a0, p0 = c["byYearArea"][y0], c["byYear"][y0]
            a1, p1 = c["byYearArea"][y1], c["byYear"][y1]
            if a0 > 0 and a1 > 0 and p0 > 0:
                yld0 = p0 / a0
                yld1 = p1 / a1
                yield_growth = round(((yld1 - yld0) / yld0) * 100.0, 2)

        crop_summary.append({
            "crop": c["crop"],
            "stateCount": len(c["states"]),
            "totalArea": area,
            "totalProduction": prod,
            "avgYield": round(prod / area, 2) if area > 0 else 0.0,
            "sharePercent": round((prod / total_production) * 100, 2) if total_production > 0 else 0.0,
            "records": c["records"],
            "productionGrowthPct": prod_growth,
            "areaGrowthPct": area_growth,
            "yieldGrowthPct": yield_growth,
        })
        crop_stability.append(_compute_stability_metrics(c["crop"], c["byYear"]))

    crop_summary.sort(key=lambda x: x["totalProduction"], reverse=True)
    crop_stability.sort(key=lambda x: x["cvPercent"], reverse=True)

    state_stability = [
        _compute_stability_metrics(s["state"], s["byYear"]) for s in state_agg.values()
    ]
    state_stability.sort(key=lambda x: x["cvPercent"], reverse=True)

    # Year Aggregation (with Area, Yield, Production YoY)
    year_agg: Dict[int, Dict[str, Any]] = defaultdict(
        lambda: {"year": 0, "states": set(), "crops": set(), "area": 0.0, "production": 0.0, "records": 0}
    )
    for r in filtered:
        y = year_agg[r["Crop_Year"]]
        y["year"] = r["Crop_Year"]
        y["states"].add(r["State"])
        y["crops"].add(r["Crop"])
        y["area"] += r["Area"]
        y["production"] += r["Production"]
        y["records"] += 1

    year_summary = []
    for y in sorted(year_agg.values(), key=lambda x: x["year"]):
        area = round(y["area"], 2)
        prod = round(y["production"], 2)
        year_summary.append({
            "year": y["year"],
            "stateCount": len(y["states"]),
            "cropCount": len(y["crops"]),
            "totalArea": area,
            "totalProduction": prod,
            "avgYield": round(prod / area, 2) if area > 0 else 0.0,
            "records": y["records"],
        })

    for i, y in enumerate(year_summary):
        if i == 0:
            y["yoyGrowthPercent"] = None
            y["areaYoyPercent"] = None
            y["yieldYoyPercent"] = None
        else:
            prev = year_summary[i - 1]
            y["yoyGrowthPercent"] = (
                round(((y["totalProduction"] - prev["totalProduction"]) / prev["totalProduction"]) * 100, 2)
                if prev["totalProduction"] > 0
                else None
            )
            y["areaYoyPercent"] = (
                round(((y["totalArea"] - prev["totalArea"]) / prev["totalArea"]) * 100, 2)
                if prev["totalArea"] > 0
                else None
            )
            y["yieldYoyPercent"] = (
                round(((y["avgYield"] - prev["avgYield"]) / prev["avgYield"]) * 100, 2)
                if prev["avgYield"] > 0
                else None
            )

    # Seasonal Agriculture Analysis
    season_agg: Dict[str, Dict[str, Any]] = defaultdict(
        lambda: {"season": "", "states": set(), "crops": set(), "area": 0.0, "production": 0.0, "records": 0, "byCrop": defaultdict(float)}
    )
    season_year_agg: Dict[int, Dict[str, float]] = defaultdict(lambda: defaultdict(float))
    for r in filtered:
        sn = season_agg[r["Season"]]
        sn["season"] = r["Season"]
        sn["states"].add(r["State"])
        sn["crops"].add(r["Crop"])
        sn["area"] += r["Area"]
        sn["production"] += r["Production"]
        sn["records"] += 1
        sn["byCrop"][r["Crop"]] += r["Production"]
        season_year_agg[r["Crop_Year"]][r["Season"]] += r["Production"]

    seasonal_summary = []
    for sn in season_agg.values():
        area = round(sn["area"], 2)
        prod = round(sn["production"], 2)
        top_crops = sorted(sn["byCrop"].items(), key=lambda x: x[1], reverse=True)[:5]
        seasonal_summary.append({
            "season": sn["season"],
            "stateCount": len(sn["states"]),
            "cropCount": len(sn["crops"]),
            "totalArea": area,
            "totalProduction": prod,
            "avgYield": round(prod / area, 2) if area > 0 else 0.0,
            "sharePercent": round((prod / total_production) * 100, 2) if total_production > 0 else 0.0,
            "topCrops": [{"crop": c, "production": round(p, 2)} for c, p in top_crops],
        })
    seasonal_summary.sort(key=lambda x: x["totalProduction"], reverse=True)

    seasonal_trends = []
    for yr in sorted(season_year_agg.keys()):
        entry: Dict[str, Any] = {"year": yr}
        for s_name, s_prod in season_year_agg[yr].items():
            entry[s_name] = round(s_prod, 2)
        seasonal_trends.append(entry)

    # Crop Concentration Heatmap Matrix (Top 12 States x Top 8 Crops)
    top_heatmap_crops = [c["crop"] for c in crop_summary[:8]]
    crop_heatmap = []
    for st in state_summary[:12]:
        s_obj = state_agg[st["state"]]
        row_entry: Dict[str, Any] = {"state": st["state"], "shannonIndex": st["shannonIndex"], "hhi": st["hhi"]}
        for crp in top_heatmap_crops:
            c_prod = s_obj["byCrop"].get(crp, 0.0)
            row_entry[crp] = round((c_prod / st["totalProduction"]) * 100.0, 1) if st["totalProduction"] > 0 else 0.0
        crop_heatmap.append(row_entry)

    # Agricultural Insight Engine (Strictly data-driven, citing metric + period + basis)
    insights_feed: List[Dict[str, str]] = []
    highest_state = state_summary[0] if state_summary else None
    most_produced_crop = crop_summary[0] if crop_summary else None
    highest_yielding_crop = max(crop_summary, key=lambda x: x["avgYield"]) if crop_summary else None
    latest_year = max((r["Crop_Year"] for r in filtered), default=None)

    if highest_state:
        insights_feed.append({
            "category": "Production Leader",
            "statement": f"{highest_state['state']} recorded the highest aggregate crop production in the active dataset.",
            "metric": f"{round(highest_state['totalProduction']):,} Tonnes",
            "period": f"{min(all_years)}–{max(all_years)}" if all_years else "Active Filter",
            "basis": f"Sum of Production across {highest_state['districtCount']} district(s) and {highest_state['cropCount']} crop(s).",
        })

    if most_produced_crop:
        insights_feed.append({
            "category": "Dominant Crop",
            "statement": f"{most_produced_crop['crop']} accounts for the largest share of agricultural volume.",
            "metric": f"{most_produced_crop['sharePercent']}% ({round(most_produced_crop['totalProduction']):,} T)",
            "period": f"{min(all_years)}–{max(all_years)}" if all_years else "Active Filter",
            "basis": f"Aggregated across {most_produced_crop['stateCount']} producing state(s).",
        })

    if len(year_summary) >= 2:
        prev_y = year_summary[-2]
        last_y = year_summary[-1]
        yoy = last_y.get("yoyGrowthPercent")
        area_yoy = last_y.get("areaYoyPercent")
        yield_yoy = last_y.get("yieldYoyPercent")
        if yoy is not None:
            direction = "increased" if yoy >= 0 else "declined"
            insights_feed.append({
                "category": "Growth & Efficiency",
                "statement": f"Total production {direction} in {last_y['year']} compared with {prev_y['year']}, alongside a {area_yoy or 0:+.2f}% shift in cultivated area and {yield_yoy or 0:+.2f}% change in weighted yield.",
                "metric": f"{yoy:+.2f}% YoY Production",
                "period": f"{prev_y['year']} vs {last_y['year']}",
                "basis": "Year-over-year comparison of aggregate Production, Area, and Production/Area ratio.",
            })

    if state_summary:
        most_conc = max(state_summary, key=lambda x: x["hhi"])
        most_div = max(state_summary, key=lambda x: x["shannonIndex"])
        insights_feed.append({
            "category": "Crop Concentration",
            "statement": f"{most_conc['state']} exhibits the highest crop concentration, with {most_conc['topCrop']} representing {most_conc['topCropSharePct']}% of output; {most_div['state']} shows the highest Shannon diversity.",
            "metric": f"HHI {most_conc['hhi']} vs Shannon {most_div['shannonIndex']}",
            "period": "Full Filtered Dataset",
            "basis": "Herfindahl-Hirschman Index (sum of squared crop shares × 10,000) and Shannon Index (-Σ p_i ln p_i).",
        })

    variable_crops = [c for c in crop_stability if c["classification"] == "Highly Variable"]
    if variable_crops:
        vc = variable_crops[0]
        insights_feed.append({
            "category": "Historical Stability",
            "statement": f"{vc['name']} shows relatively high historical production variability across observed years.",
            "metric": f"CV {vc['cvPercent']}% (StdDev {round(vc['stdDev']):,} T)",
            "period": f"{vc['yearsObserved']} observed years",
            "basis": "Coefficient of Variation (StdDev / Mean × 100) ≥ 30% threshold; reflects past variance, not future prediction.",
        })
    elif crop_stability:
        sc = crop_stability[-1]
        insights_feed.append({
            "category": "Historical Stability",
            "statement": f"{sc['name']} demonstrated the most consistent historical production trajectory.",
            "metric": f"CV {sc['cvPercent']}% ({sc['classification']})",
            "period": f"{sc['yearsObserved']} observed years",
            "basis": "Coefficient of Variation (StdDev / Mean × 100) across annual totals.",
        })

    # Optional Agricultural Context Enrichment Join
    enrichment_joined = []
    if enrichment_records:
        # Pick latest enrichment row per state (or matching year_filter)
        enrich_by_state: Dict[str, Dict[str, Any]] = {}
        for er in enrichment_records:
            st_key = er["State"].lower()
            if year_filter is not None and er.get("Crop_Year") == year_filter:
                enrich_by_state[st_key] = er
            elif st_key not in enrich_by_state or (
                (er.get("Crop_Year") or 0) > (enrich_by_state[st_key].get("Crop_Year") or 0)
            ):
                enrich_by_state[st_key] = er

        for st in state_summary:
            match = enrich_by_state.get(st["state"].lower())
            if match:
                enrichment_joined.append({
                    "state": st["state"],
                    "totalProduction": st["totalProduction"],
                    "avgYield": st["avgYield"],
                    "contextYear": match.get("Crop_Year"),
                    "rainfallMm": match.get("Annual_Rainfall_mm"),
                    "irrigationPct": match.get("Irrigation_Coverage_Pct"),
                    "soilType": match.get("Dominant_Soil_Type"),
                    "avgTempC": match.get("Avg_Temp_C"),
                })

    scatter_points = sorted(filtered, key=lambda x: x["Production"], reverse=True)[:140]

    return {
        "filters": {
            "states": all_states,
            "crops": all_crops,
            "years": all_years,
            "seasons": all_seasons,
        },
        "kpis": {
            "totalProduction": round(total_production, 2),
            "totalArea": round(total_area, 2),
            "stateCount": len(states_set),
            "districtCount": len(districts_set),
            "cropCount": len(crops_set),
            "avgYield": avg_yield,
            "recordCount": len(filtered),
        },
        "insights": {
            "highestProducingState": highest_state["state"] if highest_state else "N/A",
            "highestProducingStateValue": highest_state["totalProduction"] if highest_state else 0,
            "mostProducedCrop": most_produced_crop["crop"] if most_produced_crop else "N/A",
            "mostProducedCropValue": most_produced_crop["totalProduction"] if most_produced_crop else 0,
            "highestYieldingCrop": highest_yielding_crop["crop"] if highest_yielding_crop else "N/A",
            "highestYieldingCropValue": highest_yielding_crop["avgYield"] if highest_yielding_crop else 0,
            "latestYear": latest_year,
        },
        "insightFeed": insights_feed,
        "stateSummary": state_summary,
        "cropSummary": crop_summary,
        "yearSummary": year_summary,
        "seasonalSummary": seasonal_summary,
        "seasonalTrends": seasonal_trends,
        "cropStability": crop_stability,
        "stateStability": state_stability,
        "cropHeatmap": {
            "crops": top_heatmap_crops,
            "rows": crop_heatmap,
        },
        "enrichmentJoined": enrichment_joined,
        "scatterPoints": scatter_points,
        "records": filtered,
    }


def run_pig_simulation(
    csv_text: str, custom_mapping: Optional[Dict[str, str]] = None
) -> Dict[str, Any]:
    t0 = time.time()
    parsed = parse_and_clean_csv(csv_text, custom_mapping)
    if not parsed.get("valid"):
        return parsed

    cleaned = parsed["cleanedRows"]
    analytics = compute_analytics(cleaned)
    elapsed_ms = round((time.time() - t0) * 1000, 1)

    steps = [
        {
            "id": "load",
            "script": "load_data.pig",
            "operation": "LOAD agricultural CSV data via CSVExcelStorage",
            "inputRows": parsed["rawRowCount"],
            "outputRows": parsed["rawRowCount"],
            "details": f"Loaded {parsed['rawRowCount']} raw records across {len(parsed['headers'])} columns.",
        },
        {
            "id": "filter",
            "script": "clean_data.pig",
            "operation": "FILTER invalid, missing, or non-positive Area/Production records",
            "inputRows": parsed["rawRowCount"],
            "outputRows": parsed["rawRowCount"] - parsed["invalidRowCount"],
            "details": f"Removed {parsed['invalidRowCount']} invalid or missing-value record(s).",
        },
        {
            "id": "distinct",
            "script": "clean_data.pig",
            "operation": "DISTINCT duplicate removal & Yield = Production / Area computation",
            "inputRows": parsed["rawRowCount"] - parsed["invalidRowCount"],
            "outputRows": parsed["cleanedRowCount"],
            "details": f"Removed {parsed['duplicateCount']} duplicate tuple(s); computed/verified Yield on {parsed['yieldComputedCount']} row(s).",
        },
        {
            "id": "group_state",
            "script": "state_analysis.pig",
            "operation": "GROUP BY State & calculate District counts, Area, Production, Yield",
            "inputRows": parsed["cleanedRowCount"],
            "outputRows": len(analytics["stateSummary"]),
            "details": f"Aggregated into {len(analytics['stateSummary'])} state summary groups.",
        },
        {
            "id": "group_crop",
            "script": "crop_analysis.pig",
            "operation": "GROUP BY Crop & compute Average Yield across Indian states",
            "inputRows": parsed["cleanedRowCount"],
            "outputRows": len(analytics["cropSummary"]),
            "details": f"Aggregated into {len(analytics['cropSummary'])} crop summary groups.",
        },
        {
            "id": "group_season",
            "script": "seasonal_analysis.pig",
            "operation": "GROUP BY (Season, Crop) & compute seasonal output distribution",
            "inputRows": parsed["cleanedRowCount"],
            "outputRows": len(analytics["seasonalSummary"]),
            "details": f"Aggregated into {len(analytics['seasonalSummary'])} seasonal cultivation groups.",
        },
        {
            "id": "stability_div",
            "script": "production_stability.pig & diversification_analysis.pig",
            "operation": "Prepare annual variance series & state-crop share ratios",
            "inputRows": parsed["cleanedRowCount"],
            "outputRows": len(analytics["cropStability"]),
            "details": f"Prepared stability series for {len(analytics['cropStability'])} crops and diversity shares for {len(analytics['stateSummary'])} states.",
        },
    ]

    return {
        "valid": True,
        "simulated": True,
        "engine": "Python Simulation Engine (Demo Mode — Mirrors Apache Pig Latin Logic)",
        "executionTimeMs": elapsed_ms,
        "steps": steps,
        "metrics": {
            "rawRowCount": parsed["rawRowCount"],
            "cleanedRowCount": parsed["cleanedRowCount"],
            "invalidRowCount": parsed["invalidRowCount"],
            "duplicateCount": parsed["duplicateCount"],
            "missingByColumn": parsed["missingByColumn"],
            "yieldComputedCount": parsed["yieldComputedCount"],
        },
        "outputs": {
            "cleanedPreview": cleaned[:100],
            "stateSummary": analytics["stateSummary"],
            "cropSummary": analytics["cropSummary"],
            "seasonalSummary": analytics["seasonalSummary"],
        },
    }


def execute_hive_query(
    csv_text: str, query: str, custom_mapping: Optional[Dict[str, str]] = None
) -> Dict[str, Any]:
    t0 = time.time()
    parsed = parse_and_clean_csv(csv_text, custom_mapping)
    if not parsed.get("valid"):
        return {"success": False, "error": parsed.get("error", "Invalid dataset")}

    lines = []
    for line in query.splitlines():
        stripped = line.strip()
        if stripped.startswith("--"):
            continue
        if re.match(r"^USE\s+[a-zA-Z0-9_]+\s*;?$", stripped, re.IGNORECASE):
            continue
        lines.append(line)
    cleaned_sql = "\n".join(lines).strip().rstrip(";").strip()

    if not cleaned_sql:
        return {"success": False, "error": "Query is empty. Enter a SELECT or WITH HiveQL statement."}

    first_token = re.split(r"\s+", cleaned_sql)[0].upper()
    if first_token not in {"SELECT", "WITH"}:
        return {
            "success": False,
            "error": "Demo HiveQL Sandbox supports read-only SELECT / WITH queries against crop_production and crop_production_raw.",
        }

    if ";" in cleaned_sql:
        return {"success": False, "error": "Execute one query statement at a time."}

    conn = sqlite3.connect(":memory:")
    # Register LN() math helper for HiveQL compatibility (Shannon index queries)
    conn.create_function("LN", 1, lambda x: math.log(x) if x is not None and x > 0 else 0.0)
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE crop_production (
            state TEXT,
            district TEXT,
            crop_year INTEGER,
            season TEXT,
            crop TEXT,
            area REAL,
            production REAL,
            yield REAL
        )
        """
    )
    cur.execute(
        """
        CREATE TABLE crop_production_raw (
            state TEXT,
            district TEXT,
            crop_year INTEGER,
            season TEXT,
            crop TEXT,
            area REAL,
            production REAL,
            yield REAL
        )
        """
    )

    cur.executemany(
        "INSERT INTO crop_production VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                r["State"],
                r["District"],
                r["Crop_Year"],
                r["Season"],
                r["Crop"],
                r["Area"],
                r["Production"],
                r["Yield"],
            )
            for r in parsed["cleanedRows"]
        ],
    )
    cur.executemany(
        "INSERT INTO crop_production_raw VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [
            (
                r["State"],
                r["District"],
                r["Crop_Year"],
                r["Season"],
                r["Crop"],
                r["Area"],
                r["Production"],
                r["Yield"],
            )
            for r in parsed["rawPreview"]
        ],
    )

    try:
        cur.execute(cleaned_sql)
        columns = [desc[0] for desc in cur.description] if cur.description else []
        rows = cur.fetchmany(500)
        elapsed_ms = round((time.time() - t0) * 1000, 1)
        result_rows = [dict(zip(columns, row)) for row in rows]
        return {
            "success": True,
            "simulated": True,
            "engine": "Python SQLite HiveQL Simulator (Demo Mode)",
            "executionTimeMs": elapsed_ms,
            "rowCount": len(result_rows),
            "columns": columns,
            "rows": result_rows,
        }
    except sqlite3.Error as exc:
        return {"success": False, "error": f"HiveQL Syntax / Execution Error: {str(exc)}"}
    finally:
        conn.close()


def main() -> None:
    payload = json.loads(sys.stdin.read())
    action = payload.get("action")
    csv_text = payload.get("csv", "")
    column_mapping = payload.get("columnMapping")
    enrichment_csv = payload.get("enrichmentCsv", "")

    if action == "inspect":
        result = parse_and_clean_csv(csv_text, column_mapping)
    elif action == "analyze":
        parsed = parse_and_clean_csv(csv_text, column_mapping)
        if not parsed.get("valid"):
            result = parsed
        else:
            filters = payload.get("filters") or {}
            enrichment = parse_enrichment_csv(enrichment_csv)
            analytics = compute_analytics(
                parsed["cleanedRows"],
                year_filter=filters.get("year"),
                season_filter=filters.get("season"),
                state_filter=filters.get("state"),
                crop_filter=filters.get("crop"),
                enrichment_records=enrichment.get("records"),
            )
            result = {
                "valid": True,
                "datasetStats": {
                    "headers": parsed["headers"],
                    "columnMapping": parsed["columnMapping"],
                    "hasYieldColumn": parsed["hasYieldColumn"],
                    "yieldComputedCount": parsed["yieldComputedCount"],
                    "rawRowCount": parsed["rawRowCount"],
                    "cleanedRowCount": parsed["cleanedRowCount"],
                    "invalidRowCount": parsed["invalidRowCount"],
                    "duplicateCount": parsed["duplicateCount"],
                    "missingByColumn": parsed["missingByColumn"],
                },
                "enrichmentAvailable": enrichment.get("available", False),
                "analytics": analytics,
            }
    elif action == "pig":
        result = run_pig_simulation(csv_text, column_mapping)
    elif action == "hive":
        result = execute_hive_query(csv_text, payload.get("query", ""), column_mapping)
    else:
        result = {"valid": False, "error": f"Unknown action: {action}"}

    print(json.dumps(result))


if __name__ == "__main__":
    main()
