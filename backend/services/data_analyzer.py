import pandas as pd
import numpy as np
from typing import Any


def analyze_dataframe(df: pd.DataFrame, file_id: str, file_name: str) -> dict:
    anomalies = []
    anomalies.extend(_detect_nulls(df))
    anomalies.extend(_detect_outliers(df))
    anomalies.extend(_detect_inconsistent(df))
    return {
        "file_id": file_id,
        "file_name": file_name,
        "anomalies": anomalies,
    }


def find_connector_columns(dfs: dict[str, pd.DataFrame]) -> list[dict]:
    """Find columns that appear in multiple files and could be join keys."""
    col_to_files: dict[str, list[str]] = {}
    for file_id, df in dfs.items():
        for col in df.columns:
            normalized = col.lower().strip()
            col_to_files.setdefault(normalized, []).append(file_id)

    connectors = []
    for col, files in col_to_files.items():
        if len(files) > 1:
            confidence = min(1.0, len(files) / max(len(dfs), 1))
            connectors.append({
                "column": col,
                "files": files,
                "confidence": round(confidence, 2),
                "reasoning": f"Column '{col}' appears in {len(files)} files: {', '.join(files)}",
            })
    return connectors


def _detect_nulls(df: pd.DataFrame) -> list[dict]:
    issues = []
    for col in df.columns:
        null_count = int(df[col].isna().sum())
        if null_count == 0:
            continue
        null_pct = round(null_count / len(df) * 100, 2)
        issues.append({
            "column": col,
            "issue_type": "null_values",
            "description": f"{null_pct}% of values are null/missing",
            "affected_count": null_count,
            "affected_pct": null_pct,
            "examples": [],
        })
    return issues


def _detect_outliers(df: pd.DataFrame) -> list[dict]:
    issues = []
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        series = df[col].dropna()
        if len(series) < 4:
            continue
        q1 = series.quantile(0.25)
        q3 = series.quantile(0.75)
        iqr = q3 - q1
        if iqr == 0:
            continue
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        outliers = series[(series < lower) | (series > upper)]
        if len(outliers) == 0:
            continue
        pct = round(len(outliers) / len(series) * 100, 2)
        issues.append({
            "column": col,
            "issue_type": "outliers",
            "description": f"{len(outliers)} outlier(s) detected outside [{round(lower, 2)}, {round(upper, 2)}]",
            "affected_count": int(len(outliers)),
            "affected_pct": pct,
            "examples": [round(float(v), 4) for v in outliers.head(5).tolist()],
        })
    return issues


def _detect_inconsistent(df: pd.DataFrame) -> list[dict]:
    issues = []
    for col in df.columns:
        series = df[col].dropna().astype(str)
        if len(series) < 2:
            continue

        # Mixed case inconsistency
        has_upper = any(v != v.lower() for v in series)
        has_lower = any(v == v.lower() and v != v.upper() for v in series)
        if has_upper and has_lower and series.nunique() > 1:
            issues.append({
                "column": col,
                "issue_type": "inconsistent_casing",
                "description": "Mixed casing detected (e.g. 'John' and 'john')",
                "affected_count": int(len(series)),
                "affected_pct": 100.0,
                "examples": series.unique()[:5].tolist(),
            })

        # Leading/trailing whitespace
        stripped = series.str.strip()
        ws_count = int((series != stripped).sum())
        if ws_count > 0:
            issues.append({
                "column": col,
                "issue_type": "whitespace",
                "description": f"{ws_count} value(s) have leading/trailing whitespace",
                "affected_count": ws_count,
                "affected_pct": round(ws_count / len(series) * 100, 2),
                "examples": series[series != stripped].head(3).tolist(),
            })

    return issues


def compute_summary_stats(df: pd.DataFrame) -> dict:
    stats: dict[str, Any] = {}
    for col in df.columns:
        s = df[col]
        col_stats: dict[str, Any] = {
            "dtype": str(s.dtype),
            "null_count": int(s.isna().sum()),
            "unique_count": int(s.nunique()),
        }
        if pd.api.types.is_numeric_dtype(s):
            col_stats.update({
                "min": _safe_val(s.min()),
                "max": _safe_val(s.max()),
                "mean": _safe_val(s.mean()),
                "std": _safe_val(s.std()),
            })
        else:
            top = s.dropna().value_counts().head(5).to_dict()
            col_stats["top_values"] = {str(k): int(v) for k, v in top.items()}
        stats[col] = col_stats
    return stats


def _safe_val(v: Any) -> Any:
    if v is None or (isinstance(v, float) and np.isnan(v)):
        return None
    if isinstance(v, (np.integer,)):
        return int(v)
    if isinstance(v, (np.floating,)):
        return round(float(v), 4)
    return v
