# Arsitektur Sistem

## Ringkas

```text
Gambar / frame kamera
  -> Streamlit (app/streamlit_app.py)
  -> FastAPI /v1 (src/api/main.py)
  -> preprocess (src/data/prepare_data.py, 224x224 RGB, padding)
  -> ONNX Runtime (models/model.onnx)
  -> respons JSON (kelas + confidence + top-k)
  -> UI + panduan pemilahan + riwayat CSV
```

## Modul

| Area | File | Fungsi |
| --- | --- | --- |
| Data | `src/data/prepare_data.py`, `src/data/dedup.py`, `src/data/split.py` | Audit, dedup, split stratified, struktur dataset YOLO-cls |
| Training | `src/train/train.py`, `configs/train.yaml` | Training YOLOv8-cls transfer learning |
| Evaluasi | `src/eval/evaluate.py` | Metrik, confusion matrix, ekspor/verify ONNX |
| API | `src/api/main.py`, `src/api/schemas.py`, `configs/api.yaml` | Endpoint `/health`, `/classes`, `/model`, `/predict`, `/predict/batch` |
| Demo | `app/streamlit_app.py` | Upload, kamera live/snapshot, panduan 9 kelas, riwayat CSV |

## Batasan

- Klasifikasi satu label per gambar/frame (bukan deteksi objek).
- Tidak memakai layanan AI pihak ketiga.
- Metrik test/final real-world tetap `null` sampai evaluasi final dilakukan.
