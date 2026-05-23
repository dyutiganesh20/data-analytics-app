import json
import shutil
import os
import uuid
from fastapi import APIRouter, Header, HTTPException, UploadFile, File
from pydantic import BaseModel

import session_store as store
from services.claude_client import suggest_mappings
from services.file_parser import parse_file

router = APIRouter()

UPLOAD_DIR = "uploads"


@router.post("/target/upload")
async def upload_target_schema(
    file: UploadFile = File(...),
    x_session_id: str = Header(default="default"),
):
    """Upload target table schema (JSON, CSV, or Excel with column definitions)."""
    ext = os.path.splitext(file.filename or "")[1].lower()
    fid = str(uuid.uuid4())
    dest = os.path.join(UPLOAD_DIR, f"target_{fid}{ext}")
    os.makedirs(UPLOAD_DIR, exist_ok=True)

    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        if ext == ".json":
            with open(dest, "r", encoding="utf-8") as f:
                data = json.load(f)
            if isinstance(data, list):
                columns = [str(c) for c in data]
            elif isinstance(data, dict):
                columns = list(data.keys())
            else:
                raise ValueError("JSON must be an array of column names or an object")
        else:
            df = parse_file(dest, file.filename or "")
            columns = list(df.columns)
    except Exception as e:
        os.remove(dest)
        raise HTTPException(status_code=400, detail=str(e))

    session = store.get_session(x_session_id)
    session["target_schema"] = columns
    return {"columns": columns, "count": len(columns)}


class ManualTargetSchema(BaseModel):
    columns: list[str]


@router.post("/target/manual")
def set_target_schema_manually(
    body: ManualTargetSchema,
    x_session_id: str = Header(default="default"),
):
    session = store.get_session(x_session_id)
    session["target_schema"] = body.columns
    return {"columns": body.columns}


@router.post("/suggest")
def get_mapping_suggestions(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    df = store.get_standardized_df(x_session_id)
    if df is None:
        raise HTTPException(status_code=400, detail="Run standardize first")
    target = session.get("target_schema")
    if not target:
        raise HTTPException(status_code=400, detail="Upload target schema first")

    source_cols = list(df.columns)
    mappings = suggest_mappings(source_cols, target)
    session["mappings"] = mappings
    return {"mappings": mappings}


class MappingUpdate(BaseModel):
    mappings: list[dict]


@router.post("/update")
def update_mappings(body: MappingUpdate, x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    session["mappings"] = body.mappings
    return {"mappings": body.mappings}


@router.get("/result")
def get_mappings(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    return {
        "mappings": session.get("mappings", []),
        "target_schema": session.get("target_schema"),
    }
