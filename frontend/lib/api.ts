import axios from "axios";
import { v4 as uuidv4 } from "uuid";

const SESSION_KEY = "daa_session_id";

export function getSessionId(): string {
  if (typeof window === "undefined") return "default";
  let sid = localStorage.getItem(SESSION_KEY);
  if (!sid) {
    sid = uuidv4();
    localStorage.setItem(SESSION_KEY, sid);
  }
  return sid;
}

const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  config.headers["x-session-id"] = getSessionId();
  return config;
});

// ── Upload ────────────────────────────────────────────────────────────────────
export async function uploadFiles(files: File[]) {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  const { data } = await api.post("/upload/", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function deleteFile(fileId: string) {
  const { data } = await api.delete(`/upload/${fileId}`);
  return data;
}

export async function listFiles() {
  const { data } = await api.get("/upload/list");
  return data;
}

// ── Analysis ──────────────────────────────────────────────────────────────────
export async function getSchemas() {
  const { data } = await api.get("/analysis/schemas");
  return data;
}

export async function getAnomalies() {
  const { data } = await api.get("/analysis/anomalies");
  return data;
}

export async function getConnectors() {
  const { data } = await api.get("/analysis/connectors");
  return data;
}

export async function detectContext() {
  const { data } = await api.post("/analysis/context/detect");
  return data;
}

export async function setContext(context: string) {
  const { data } = await api.post("/analysis/context/set", { context });
  return data;
}

export async function getContext() {
  const { data } = await api.get("/analysis/context");
  return data;
}

// ── Standardize ───────────────────────────────────────────────────────────────
export async function getStdSuggestions() {
  const { data } = await api.post("/standardize/suggest");
  return data;
}

export async function applyStandardize(payload: {
  rules: object[];
  join_column?: string | null;
}) {
  const { data } = await api.post("/standardize/apply", payload);
  return data;
}

export async function getStandardizedResult() {
  const { data } = await api.get("/standardize/result");
  return data;
}

// ── Mapping ───────────────────────────────────────────────────────────────────
export async function uploadTargetSchema(file: File) {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post("/mapping/target/upload", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function setManualTargetSchema(columns: string[]) {
  const { data } = await api.post("/mapping/target/manual", { columns });
  return data;
}

export async function getMappingSuggestions() {
  const { data } = await api.post("/mapping/suggest");
  return data;
}

export async function updateMappings(mappings: object[]) {
  const { data } = await api.post("/mapping/update", { mappings });
  return data;
}

export async function getMappings() {
  const { data } = await api.get("/mapping/result");
  return data;
}

// ── Trends ────────────────────────────────────────────────────────────────────
export async function analyzeTrends() {
  const { data } = await api.post("/trends/analyze");
  return data;
}

export async function getTrendResult() {
  const { data } = await api.get("/trends/result");
  return data;
}

export async function askQuestion(question: string) {
  const { data } = await api.post("/trends/ask", { question });
  return data;
}

export async function getVisualizeData() {
  const { data } = await api.get("/trends/visualize-data");
  return data;
}
