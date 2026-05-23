import os
import uuid
import shutil
from fastapi import APIRouter, UploadFile, File, Header, HTTPException
from fastapi.responses import JSONResponse

import session_store as store
from services.file_parser import parse_file, extract_schema_info
from services.data_analyzer import analyze_dataframe

router = APIRouter()

ALLOWED_EXTENSIONS = {".xlsx", ".xls", ".csv", ".json", ".sql", ".tsv"}
UPLOAD_DIR = "uploads"


@router.post("/")
async def upload_files(
    files: list[UploadFile] = File(...),
    x_session_id: str = Header(default="default"),
):
    results = []
    for file in files:
        ext = os.path.splitext(file.filename or "")[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            results.append({"name": file.filename, "error": f"Unsupported file type: {ext}"})
            continue

        file_id = str(uuid.uuid4())
        dest = os.path.join(UPLOAD_DIR, f"{file_id}{ext}")
        os.makedirs(UPLOAD_DIR, exist_ok=True)

        with open(dest, "wb") as f:
            shutil.copyfileobj(file.file, f)

        try:
            df = parse_file(dest, file.filename or "")
            schema = extract_schema_info(df, file_id, file.filename or "")
            analysis = analyze_dataframe(df, file_id, file.filename or "")
            store.set_df(x_session_id, file_id, file.filename or "", dest, df)
            store.get_session(x_session_id)["schemas"][file_id] = schema
            store.get_session(x_session_id)["analyses"][file_id] = analysis
            results.append({
                "id": file_id,
                "name": file.filename,
                "size": os.path.getsize(dest),
                "type": ext.lstrip("."),
                "row_count": schema["row_count"],
                "column_count": schema["column_count"],
            })
        except Exception as e:
            os.remove(dest)
            results.append({"name": file.filename, "error": str(e)})

    return {"uploaded": results}


@router.delete("/{file_id}")
def delete_file(file_id: str, x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    entry = session["files"].get(file_id)
    if not entry:
        raise HTTPException(status_code=404, detail="File not found")
    try:
        if os.path.exists(entry["path"]):
            os.remove(entry["path"])
    except Exception:
        pass
    store.delete_file(x_session_id, file_id)
    return {"deleted": file_id}


@router.get("/list")
def list_files(x_session_id: str = Header(default="default")):
    session = store.get_session(x_session_id)
    files = []
    for fid, v in session["files"].items():
        schema = session["schemas"].get(fid, {})
        files.append({
            "id": fid,
            "name": v["name"],
            "row_count": schema.get("row_count", 0),
            "column_count": schema.get("column_count", 0),
        })
    return {"files": files}
