from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel
from typing import Any

import session_store as store
from services.claude_client import suggest_standardization
from services.standardizer import (
    apply_standardization,
    merge_dataframes,
    dataframe_to_records,
    detect_date_columns,
)

router = APIRouter()


@router.post("/suggest")
def get_suggestions(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    schemas = list(session["schemas"].values())
    if not schemas:
        raise HTTPException(status_code=400, detail="No files uploaded")

    dfs = store.get_all_dfs(x_session_id)
    samples: dict[str, Any] = {}
    for fid, df in dfs.items():
        name = session["files"][fid]["name"]
        samples[name] = df.head(5).where(df.head(5).notna(), other=None).to_dict(orient="records")

    suggestions = suggest_standardization(schemas, samples)
    session["std_suggestions"] = suggestions
    return {"suggestions": suggestions}


class StandardizeRule(BaseModel):
    field: str
    issue_type: str
    chosen_option: str | None = None
    custom_definition: str | None = None


class ApplyStandardizeRequest(BaseModel):
    rules: list[StandardizeRule]
    join_column: str | None = None
    aggregation_column: str | None = None
    aggregation_func: str | None = None


@router.post("/apply")
def apply_and_merge(body: ApplyStandardizeRequest, x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    dfs = store.get_all_dfs(x_session_id)
    if not dfs:
        raise HTTPException(status_code=400, detail="No files uploaded")

    rules = [r.model_dump() for r in body.rules]

    # Apply standardization rules to each dataframe
    standardized: dict[str, Any] = {}
    for fid, df in dfs.items():
        standardized[fid] = apply_standardization(df, rules)

    # Merge
    merged = merge_dataframes(standardized, join_column=body.join_column)
    store.set_standardized_df(x_session_id, merged)
    session["std_rules"] = rules

    records = dataframe_to_records(merged)
    return {
        "row_count": len(merged),
        "column_count": len(merged.columns),
        "columns": list(merged.columns),
        "preview": records[:100],
    }


@router.get("/result")
def get_standardized(x_session_id: str = Header(default="default")):
    df = store.get_standardized_df(x_session_id)
    if df is None:
        return {"available": False}
    records = dataframe_to_records(df)
    return {
        "available": True,
        "row_count": len(df),
        "column_count": len(df.columns),
        "columns": list(df.columns),
        "preview": records[:100],
    }


@router.get("/suggestions")
def get_saved_suggestions(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    return {"suggestions": session.get("std_suggestions", [])}
