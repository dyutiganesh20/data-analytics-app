import json
import io
import re
import pandas as pd
import sqlparse
from pathlib import Path
from typing import Any


def parse_file(path: str, filename: str) -> pd.DataFrame:
    ext = Path(filename).suffix.lower()
    if ext in (".xlsx", ".xls"):
        return pd.read_excel(path)
    if ext == ".csv":
        return pd.read_csv(path, encoding="utf-8", encoding_errors="replace")
    if ext == ".json":
        with open(path, "r", encoding="utf-8") as f:
            data = json.load(f)
        if isinstance(data, list):
            return pd.DataFrame(data)
        if isinstance(data, dict):
            # Try to find the first list value
            for v in data.values():
                if isinstance(v, list):
                    return pd.DataFrame(v)
            return pd.DataFrame([data])
    if ext == ".sql":
        return _parse_sql_inserts(path)
    if ext == ".tsv":
        return pd.read_csv(path, sep="\t", encoding="utf-8", encoding_errors="replace")
    raise ValueError(f"Unsupported file type: {ext}")


def _parse_sql_inserts(path: str) -> pd.DataFrame:
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        sql = f.read()

    statements = sqlparse.parse(sql)
    rows: list[dict] = []
    columns: list[str] = []

    for stmt in statements:
        flat = str(stmt).strip()
        # Match INSERT INTO table (col1, col2) VALUES (v1, v2)
        col_match = re.search(
            r"INSERT\s+INTO\s+\S+\s*\(([^)]+)\)\s*VALUES",
            flat,
            re.IGNORECASE,
        )
        val_match = re.search(
            r"VALUES\s*\((.+)\)\s*;?$",
            flat,
            re.IGNORECASE | re.DOTALL,
        )
        if col_match and val_match:
            if not columns:
                columns = [c.strip().strip("`\"'") for c in col_match.group(1).split(",")]
            raw_vals = val_match.group(1)
            vals = _split_sql_values(raw_vals)
            if len(vals) == len(columns):
                rows.append(dict(zip(columns, vals)))

    if rows:
        return pd.DataFrame(rows)
    # Fallback: try CREATE TABLE to at least get column names
    create_match = re.search(
        r"CREATE\s+TABLE\s+\S+\s*\((.+?)\)\s*;",
        sql,
        re.IGNORECASE | re.DOTALL,
    )
    if create_match:
        col_defs = create_match.group(1).split(",")
        cols = []
        for cd in col_defs:
            parts = cd.strip().split()
            if parts and not parts[0].upper() in ("PRIMARY", "FOREIGN", "UNIQUE", "INDEX", "KEY", "CONSTRAINT"):
                cols.append(parts[0].strip("`\"'"))
        if cols:
            return pd.DataFrame(columns=cols)
    return pd.DataFrame()


def _split_sql_values(raw: str) -> list[Any]:
    values = []
    current = ""
    in_str = False
    str_char = ""
    for ch in raw:
        if in_str:
            current += ch
            if ch == str_char:
                in_str = False
        elif ch in ("'", '"'):
            in_str = True
            str_char = ch
            current += ch
        elif ch == ",":
            values.append(_cast_sql_value(current.strip()))
            current = ""
        else:
            current += ch
    if current.strip():
        values.append(_cast_sql_value(current.strip()))
    return values


def _cast_sql_value(v: str) -> Any:
    if v.upper() == "NULL":
        return None
    if (v.startswith("'") and v.endswith("'")) or (v.startswith('"') and v.endswith('"')):
        return v[1:-1]
    try:
        return int(v)
    except ValueError:
        pass
    try:
        return float(v)
    except ValueError:
        pass
    return v


def extract_schema_info(df: pd.DataFrame, file_id: str, file_name: str) -> dict:
    columns = []
    for col in df.columns:
        series = df[col]
        null_count = int(series.isna().sum())
        non_null = int(series.notna().sum())
        sample = series.dropna().head(5).tolist()
        sample = [str(s) if not isinstance(s, (int, float, bool, type(None))) else s for s in sample]
        columns.append({
            "name": str(col),
            "dtype": str(series.dtype),
            "non_null_count": non_null,
            "null_count": null_count,
            "null_pct": round(null_count / max(len(series), 1) * 100, 2),
            "unique_count": int(series.nunique()),
            "sample_values": sample,
        })
    return {
        "file_id": file_id,
        "file_name": file_name,
        "row_count": len(df),
        "column_count": len(df.columns),
        "columns": columns,
    }
