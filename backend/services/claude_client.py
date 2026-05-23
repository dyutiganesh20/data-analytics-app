import os
import json
import anthropic

_client: anthropic.Anthropic | None = None


def get_client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        api_key = os.getenv("ANTHROPIC_API_KEY")
        if not api_key:
            raise ValueError("ANTHROPIC_API_KEY environment variable is not set")
        _client = anthropic.Anthropic(api_key=api_key)
    return _client


def _call(system: str, user: str, max_tokens: int = 2048) -> str:
    client = get_client()
    msg = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=max_tokens,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return msg.content[0].text


def detect_context(schemas: list[dict]) -> list[dict]:
    schema_summary = json.dumps(schemas, indent=2)
    system = (
        "You are a data analyst. Given dataset schemas (column names, types, samples), "
        "identify what kind of data this is (e.g. HR data, sales data, customer data, "
        "financial data, inventory data, etc.). Return a JSON array of suggestions, "
        "each with: label (string), confidence (0.0-1.0), reasoning (string). "
        "Return ONLY valid JSON, no markdown, no explanation."
    )
    user = f"Schemas:\n{schema_summary}\n\nReturn JSON array of context suggestions."
    raw = _call(system, user)
    raw = raw.strip()
    if raw.startswith("```"):
        raw = "\n".join(raw.split("\n")[1:-1])
    return json.loads(raw)


def suggest_standardization(schemas: list[dict], sample_data: dict) -> list[dict]:
    payload = json.dumps({"schemas": schemas, "samples": sample_data}, indent=2)
    system = (
        "You are a data standardization expert. Analyze the schemas and sample data from "
        "multiple files and identify standardization issues such as: inconsistent date formats, "
        "different naming conventions, mixed data types, etc. "
        "Return a JSON array of suggestions, each with: "
        "field (string), issue (string), options (array of strings), recommended (string), "
        "allow_custom (boolean). Return ONLY valid JSON, no markdown."
    )
    user = f"Data:\n{payload}\n\nReturn JSON array of standardization suggestions."
    raw = _call(system, user, max_tokens=3000)
    raw = raw.strip()
    if raw.startswith("```"):
        raw = "\n".join(raw.split("\n")[1:-1])
    return json.loads(raw)


def suggest_mappings(source_columns: list[str], target_columns: list[str]) -> list[dict]:
    system = (
        "You are a data mapping expert. Map source columns to target columns based on semantic similarity. "
        "Return a JSON array where each item has: "
        "source_field (string), target_field (string or null if no match), "
        "confidence (0.0-1.0), reasoning (string). "
        "Return ONLY valid JSON, no markdown."
    )
    user = (
        f"Source columns: {json.dumps(source_columns)}\n"
        f"Target columns: {json.dumps(target_columns)}\n"
        "Return JSON array of mappings."
    )
    raw = _call(system, user)
    raw = raw.strip()
    if raw.startswith("```"):
        raw = "\n".join(raw.split("\n")[1:-1])
    return json.loads(raw)


def analyze_trends(data_summary: dict) -> dict:
    payload = json.dumps(data_summary, indent=2)
    system = (
        "You are a senior data analyst. Analyze the dataset summary and provide: "
        "1) A list of trend observations (title, description, columns_involved, severity: low/medium/high). "
        "2) Key insights about the data. "
        "Return JSON with keys: observations (array), insights (array of strings). "
        "Return ONLY valid JSON, no markdown."
    )
    user = f"Dataset summary:\n{payload}\n\nReturn JSON with observations and insights."
    raw = _call(system, user, max_tokens=3000)
    raw = raw.strip()
    if raw.startswith("```"):
        raw = "\n".join(raw.split("\n")[1:-1])
    return json.loads(raw)


def answer_question(question: str, data_summary: dict, context: str) -> str:
    payload = json.dumps(data_summary, indent=2)
    system = (
        f"You are a data analyst working with {context} data. "
        "Answer questions about the dataset clearly and concisely based on the provided summary."
    )
    user = f"Dataset summary:\n{payload}\n\nQuestion: {question}"
    return _call(system, user, max_tokens=1024)
