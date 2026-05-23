import pandas as pd
import numpy as np
from typing import Any


def apply_standardization(df: pd.DataFrame, rules: list[dict]) -> pd.DataFrame:
    df = df.copy()
    for rule in rules:
        field = rule.get("field")
        chosen = rule.get("chosen_option")
        custom = rule.get("custom_definition")

        if field not in df.columns:
            continue

        if rule.get("issue_type") == "date_format":
            fmt = custom if custom else chosen
            if fmt:
                df[field] = pd.to_datetime(df[field], errors="coerce").dt.strftime(fmt)

        elif rule.get("issue_type") == "casing":
            if chosen == "UPPER":
                df[field] = df[field].astype(str).str.upper()
            elif chosen == "lower":
                df[field] = df[field].astype(str).str.lower()
            elif chosen == "Title Case":
                df[field] = df[field].astype(str).str.title()

        elif rule.get("issue_type") == "trim_whitespace":
            df[field] = df[field].astype(str).str.strip()

        elif rule.get("issue_type") == "aggregation":
            agg_func = custom if custom else chosen
            if field in df.columns:
                if agg_func in ("sum", "mean", "max", "min", "first", "last", "count"):
                    df[field] = df.groupby(df.index)[field].transform(agg_func)

    return df


def merge_dataframes(dfs: dict[str, pd.DataFrame], join_column: str | None = None) -> pd.DataFrame:
    frames = list(dfs.values())
    if not frames:
        return pd.DataFrame()
    if len(frames) == 1:
        return frames[0].copy()

    if join_column:
        # Outer join on the connector column
        merged = frames[0]
        for frame in frames[1:]:
            common_cols = [c for c in merged.columns if c in frame.columns and c != join_column]
            # Suffix duplicates
            merged = pd.merge(merged, frame, on=join_column, how="outer", suffixes=("", "_dup"))
            # Drop duplicate columns
            dup_cols = [c for c in merged.columns if c.endswith("_dup")]
            merged = merged.drop(columns=dup_cols)
        return merged
    else:
        # Concatenate all frames
        return pd.concat(frames, ignore_index=True, sort=False)


def dataframe_to_records(df: pd.DataFrame, max_rows: int = 500) -> list[dict]:
    df = df.head(max_rows).copy()
    for col in df.columns:
        if pd.api.types.is_datetime64_any_dtype(df[col]):
            df[col] = df[col].astype(str)
        elif df[col].dtype == object:
            pass
        elif pd.api.types.is_float_dtype(df[col]):
            df[col] = df[col].where(df[col].notna(), other=None)
    return df.where(pd.notnull(df), other=None).to_dict(orient="records")


def detect_date_columns(df: pd.DataFrame) -> list[str]:
    date_cols = []
    for col in df.columns:
        if pd.api.types.is_datetime64_any_dtype(df[col]):
            date_cols.append(col)
            continue
        sample = df[col].dropna().astype(str).head(20)
        parsed = pd.to_datetime(sample, errors="coerce")
        if parsed.notna().mean() > 0.7:
            date_cols.append(col)
    return date_cols
