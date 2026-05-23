from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

import session_store as store
from services.claude_client import analyze_trends, answer_question
from services.data_analyzer import compute_summary_stats
from services.standardizer import dataframe_to_records

router = APIRouter()


@router.post("/analyze")
def run_trend_analysis(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    df = store.get_standardized_df(x_session_id)
    if df is None:
        raise HTTPException(status_code=400, detail="Run standardize first to get the final table")

    stats = compute_summary_stats(df)
    context = session.get("context") or "unknown"
    summary = {
        "context": context,
        "row_count": len(df),
        "column_count": len(df.columns),
        "columns": list(df.columns),
        "stats": stats,
    }
    result = analyze_trends(summary)
    session["trend_result"] = result
    return result


@router.get("/result")
def get_trend_result(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    result = session.get("trend_result")
    if not result:
        return {"available": False}
    return {"available": True, **result}


class QuestionRequest(BaseModel):
    question: str


@router.post("/ask")
def ask_question(body: QuestionRequest, x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    df = store.get_standardized_df(x_session_id)
    if df is None:
        raise HTTPException(status_code=400, detail="Run standardize first")

    stats = compute_summary_stats(df)
    context = session.get("context") or "unknown"
    summary = {
        "context": context,
        "row_count": len(df),
        "columns": list(df.columns),
        "stats": stats,
    }
    answer = answer_question(body.question, summary, context)
    return {"question": body.question, "answer": answer}


@router.get("/visualize-data")
def get_visualize_data(x_session_id: str = Header(default="default")):
    """Return the standardized data in a format suitable for chart rendering."""
    df = store.get_standardized_df(x_session_id)
    if df is None:
        return {"available": False}

    import pandas as pd
    numeric_cols = df.select_dtypes(include=["number"]).columns.tolist()
    categorical_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()

    charts = []

    # Bar charts for top categorical columns
    for col in categorical_cols[:3]:
        counts = df[col].value_counts().head(10)
        charts.append({
            "type": "bar",
            "title": f"Distribution of {col}",
            "x_key": col,
            "y_key": "count",
            "data": [{"name": str(k), col: str(k), "count": int(v)} for k, v in counts.items()],
        })

    # Line/area charts for numeric columns (if index-like)
    for col in numeric_cols[:2]:
        sample = df[col].dropna().head(50)
        charts.append({
            "type": "line",
            "title": f"Trend of {col}",
            "x_key": "index",
            "y_key": col,
            "data": [{"index": i, col: round(float(v), 4)} for i, v in enumerate(sample)],
        })

    return {"available": True, "charts": charts, "numeric_cols": numeric_cols, "categorical_cols": categorical_cols}
