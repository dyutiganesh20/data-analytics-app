from pydantic import BaseModel
from typing import Any, Optional


class UploadedFile(BaseModel):
    id: str
    name: str
    type: str
    size: int
    path: str


class ColumnSchema(BaseModel):
    name: str
    dtype: str
    non_null_count: int
    null_count: int
    null_pct: float
    unique_count: int
    sample_values: list[Any]


class FileSchema(BaseModel):
    file_id: str
    file_name: str
    row_count: int
    column_count: int
    columns: list[ColumnSchema]


class ContextSuggestion(BaseModel):
    label: str
    confidence: float
    reasoning: str


class Anomaly(BaseModel):
    column: str
    issue_type: str
    description: str
    affected_count: int
    affected_pct: float
    examples: list[Any]


class ConnectorColumn(BaseModel):
    column: str
    files: list[str]
    confidence: float
    reasoning: str


class StandardizationSuggestion(BaseModel):
    field: str
    issue: str
    options: list[str]
    recommended: str
    allow_custom: bool


class MappingEntry(BaseModel):
    source_field: str
    target_field: str
    confidence: float
    reasoning: str
    accepted: bool = False
    user_defined: bool = False


class TrendObservation(BaseModel):
    title: str
    description: str
    columns_involved: list[str]
    severity: str
