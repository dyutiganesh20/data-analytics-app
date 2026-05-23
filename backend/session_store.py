"""
Simple in-memory session store for local use.
Each session holds uploaded DataFrames, schemas, analysis results, etc.
"""
import pandas as pd
from typing import Any

_sessions: dict[str, dict[str, Any]] = {}


def get_session(session_id: str) -> dict[str, Any]:
    if session_id not in _sessions:
        _sessions[session_id] = {
            "files": {},           # file_id -> {name, path, df}
            "schemas": {},         # file_id -> schema dict
            "analyses": {},        # file_id -> analysis dict
            "context": None,       # chosen context string
            "context_suggestions": [],
            "std_suggestions": [],
            "std_rules": [],
            "standardized_df": None,
            "mappings": [],
            "target_schema": None,
        }
    return _sessions[session_id]


def set_df(session_id: str, file_id: str, name: str, path: str, df: pd.DataFrame) -> None:
    s = get_session(session_id)
    s["files"][file_id] = {"name": name, "path": path, "df": df}


def get_df(session_id: str, file_id: str) -> pd.DataFrame | None:
    s = get_session(session_id)
    entry = s["files"].get(file_id)
    return entry["df"] if entry else None


def get_all_dfs(session_id: str) -> dict[str, pd.DataFrame]:
    s = get_session(session_id)
    return {fid: v["df"] for fid, v in s["files"].items()}


def get_standardized_df(session_id: str) -> pd.DataFrame | None:
    return get_session(session_id).get("standardized_df")


def set_standardized_df(session_id: str, df: pd.DataFrame) -> None:
    get_session(session_id)["standardized_df"] = df


def delete_file(session_id: str, file_id: str) -> None:
    s = get_session(session_id)
    s["files"].pop(file_id, None)
    s["schemas"].pop(file_id, None)
    s["analyses"].pop(file_id, None)
