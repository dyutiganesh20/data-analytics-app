import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv

from routers import upload, analysis, standardize, mapping, trends

load_dotenv()

app = FastAPI(title="Data Analytics API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(upload.router, prefix="/api/upload", tags=["upload"])
app.include_router(analysis.router, prefix="/api/analysis", tags=["analysis"])
app.include_router(standardize.router, prefix="/api/standardize", tags=["standardize"])
app.include_router(mapping.router, prefix="/api/mapping", tags=["mapping"])
app.include_router(trends.router, prefix="/api/trends", tags=["trends"])

os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


@app.get("/")
def root():
    return {"message": "Data Analytics API is running"}


@app.get("/api/health")
def health():
    return {"status": "ok"}
