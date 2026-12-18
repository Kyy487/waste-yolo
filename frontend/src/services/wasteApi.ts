export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  api_version: string;
}

export interface ClassItem { index: number; name: string }
export interface ClassesResponse { classes: ClassItem[] }

export interface ModelMetrics { test_accuracy: number | null; test_macro_f1: number | null }
export interface ModelInfoResponse {
  name: string;
  version: string;
  architecture: string;
  input_size: number;
  num_classes: number;
  format: string;
  trained_on: string;
  metrics: ModelMetrics;
}

export interface ClassScore { class: string; confidence: number }
export interface PredictResponse {
  predicted_class: string;
  confidence: number;
  top_k: ClassScore[];
  inference_ms: number;
  model_version: string;
}

export interface BatchPredictionItem {
  filename: string;
  predicted_class: string;
  confidence: number;
  top_k: ClassScore[];
}

export interface BatchErrorItem {
  filename: string;
  error: { code: string; message: string; details: unknown };
}

export type BatchResultItem = BatchPredictionItem | BatchErrorItem;

export interface BatchPredictResponse {
  results: BatchResultItem[];
  inference_ms: number;
  model_version: string;
}

export function isBatchErrorItem(item: BatchResultItem): item is BatchErrorItem {
  return 'error' in item;
}

export interface ApiErrorBody { error: { code: string; message: string; details: unknown } }

export type ApiStatus = 'checking' | 'online' | 'offline';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

export function getApiBase(): string {
  return API_BASE;
}

async function parseResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let payload: unknown = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = text; }
  if (!response.ok) {
    const err = payload as ApiErrorBody | null;
    const message = err?.error?.message || `Permintaan gagal (${response.status}).`;
    const code = err?.error?.code || `HTTP_${response.status}`;
    throw new Error(`${code}: ${message}`);
  }
  return payload as T;
}

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE}/v1/health`);
  return parseResponse<HealthResponse>(response);
}

export async function fetchClasses(): Promise<ClassesResponse> {
  const response = await fetch(`${API_BASE}/v1/classes`);
  return parseResponse<ClassesResponse>(response);
}

export async function fetchModelInfo(): Promise<ModelInfoResponse> {
  const response = await fetch(`${API_BASE}/v1/model`);
  return parseResponse<ModelInfoResponse>(response);
}

export async function predictImage(file: Blob, filename: string, topK = 3): Promise<PredictResponse> {
  const form = new FormData();
  form.append('file', file, filename);
  const url = new URL(`${API_BASE}/v1/predict`);
  url.searchParams.set('top_k', String(topK));
  const response = await fetch(url.toString(), { method: 'POST', body: form });
  return parseResponse<PredictResponse>(response);
}

export async function predictBatch(files: File[], topK = 3): Promise<BatchPredictResponse> {
  const form = new FormData();
  for (const file of files) {
    form.append('files', file, file.name);
  }
  const url = new URL(`${API_BASE}/v1/predict/batch`);
  url.searchParams.set('top_k', String(topK));
  const response = await fetch(url.toString(), { method: 'POST', body: form });
  return parseResponse<BatchPredictResponse>(response);
}

export async function fetchImageAsFile(url: string, filename: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Gagal memuat sampel (${response.status}).`);
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  const blob = await response.blob();
  const isImageType = contentType.startsWith('image/') || blob.type.startsWith('image/');
  if (!isImageType) {
    throw new Error('Sampel bukan file gambar yang valid (cek folder frontend/public/samples).');
  }
  const mime = contentType.startsWith('image/') ? contentType.split(';')[0] : (blob.type || 'image/jpeg');
  return new File([blob], filename, { type: mime });
}
