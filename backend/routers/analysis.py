from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

import session_store as store
from services.claude_client import detect_context
from services.data_analyzer import find_connector_columns

router = APIRouter()


@router.get("/schemas")
def get_schemas(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    return {"schemas": list(session["schemas"].values())}


@router.get("/anomalies")
def get_anomalies(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    return {"analyses": list(session["analyses"].values())}


@router.get("/connectors")
def get_connectors(x_session_id: str = Header(default="default")):
    dfs = store.get_all_dfs(x_session_id)
    if not dfs:
        return {"connectors": []}
    connectors = find_connector_columns(dfs)
    return {"connectors": connectors}


@router.post("/context/detect")
def detect_data_context(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    schemas = list(session["schemas"].values())
    if not schemas:
        raise HTTPException(status_code=400, detail="No files uploaded yet")
    suggestions = detect_context(schemas)
    session["context_suggestions"] = suggestions
    return {"suggestions": suggestions}


class ContextInput(BaseModel):
    context: str


@router.post("/context/set")
def set_context(body: ContextInput, x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    session["context"] = body.context
    return {"context": body.context}


@router.get("/context")
def get_context(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    return {
        "context": session.get("context"),
        "suggestions": session.get("context_suggestions", []),
    }
