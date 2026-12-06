# Arsitektur Sistem & Hasil Baseline E1

Dokumen ini menjelaskan alur end-to-end sistem klasifikasi 9 kelas sampah berbasis **YOLO-cls** (bukan object detection), peta modul di `src/` & `app/`, serta capaian aktual pelatihan **Baseline E1**.

---

## 1. Alur End-to-End

```text
[1. Data Pipeline]                 [2. Training]                    [3. Evaluasi & Ekspor]
data/raw/ (35.168 gambar)          data/processed/dataset/          runs/.../weights/best.pt
  -> src/data/dedup.py (pHash)       -> src/train/train.py            -> src/eval/evaluate.py
  -> src/data/prepare_data.py        -> YOLOv8n-cls (50 epoch)        -> metrics.json, CM, errors.csv
  -> src/data/split.py (70/15/15)    -> results/experiments.csv       -> models/model.onnx (1x3x224x224)
  -> 30.644 gambar bersih

[4. Inferensi & Demo (Dipakai di Laptop Teman — Tanpa Training Ulang)]
models/model.onnx
  -> src/api/main.py (FastAPI /v1 + ONNX Runtime CPU + praproses OpenCV identik)
  -> app/streamlit_app.py (Upload Gambar, Kamera Real-time + BBox OpenCV, Panduan Pemilahan, Riwayat CSV)
```

### Prinsip Arsitektur Utama

- **Klasifikasi, bukan object detection:** Dataset MWCD tidak memiliki label bounding box (1 gambar = 1 label kelas). Kotak deteksi pada `app/streamlit_app.py` (`detect_object_bbox`) adalah *foreground contour helper* berbasis OpenCV (Canny + morfologi) untuk membantu memfokuskan objek di kamera, sedangkan klasifikasi jenis sampah sepenuhnya dilakukan oleh model `yolov8n-cls` (ONNX) di server API.
- **Praproses identik antara training & inferensi:** API memanggil `preprocess_image()` langsung dari `src/data/prepare_data.py` (resize `224×224` dengan padding menjaga rasio aspek, konversi BGR → RGB) lalu skala `/ 255.0` ke tensor `(1, 3, 224, 224)`.
- **Pemisahan Demo & Model:** `app/streamlit_app.py` tidak pernah memuat model `.pt`/`.onnx` secara langsung; seluruh prediksi lewat HTTP ke FastAPI `/v1`.
- **Konfigurasi terpusat:** Seluruh parameter (seed `42`, urutan 9 kelas, `imgsz=224`, batas upload `5 MB`, batas batch `16`, rentang `top_k`) dibaca dari `configs/*.yaml`.

---

## 2. Peta File di `src/`, `app/`, dan `configs/`

| Path | Tanggung Jawab |
| --- | --- |
| `configs/data.yaml` | Seed `42`, urutan 9 kelas, lokasi dataset, rasio split `70/15/15`, parameter praproses OpenCV & deduplikasi pHash |
| `configs/train.yaml` | Run ID, arsitektur `yolov8n-cls`, hyperparameter training (`epochs=50`, `imgsz=224`, `batch=32`, `patience=10`) |
| `configs/api.yaml` | Host/port API, prefix `/v1`, lokasi `models/model.onnx` & `models/model_card.json`, batas upload `5 MB`, `top_k` `1–9`, `batch_limit=16` |
| `src/utils/io.py` | Helper baca YAML, tulis/append CSV, hitung SHA-1, dan buat direktori |
| `src/utils/logging.py` | Konfigurasi format logger seragam untuk seluruh skrip `src/` |
| `src/utils/seed.py` | Kunci seed acak Python, NumPy, dan PyTorch (`seed=42`) |
| `src/data/dedup.py` | Deduplikasi SHA-1 & perceptual hash (`ImageHash`) serta penghapusan label konflik |
| `src/data/split.py` | Split stratified 70% train / 15% val / 15% test dengan `seed=42` |
| `src/data/prepare_data.py` | Pipeline end-to-end praproses OpenCV (`preprocess_image`), audit data, dan pembuatan struktur folder YOLO-cls |
| `src/train/train.py` | Entry point training YOLO-cls dengan artefak reprodusibel (`config.yaml`, `train.log`, `metadata.json`, `results/experiments.csv`) |
| `src/eval/evaluate.py` | Evaluasi metrik per kelas, `macro-F1`, `min_class_f1`, confusion matrix (CSV + PNG), `errors.csv`, serta ekspor & verifikasi ONNX (`--export-onnx`) |
| `src/api/schemas.py` | Skema Pydantic untuk seluruh request/response & format error seragam API `/v1` |
| `src/api/main.py` | Server FastAPI `/v1` (`OnnxClassifier`, lifespan model loader, middleware request logging tanpa simpan gambar, exception handler seragam) |
| `app/streamlit_app.py` | Aplikasi demo Streamlit 3 tab: **Unggah Gambar**, **Kamera Real-time** (Live Webcam + Snapshot + OpenCV contour bbox), dan **Riwayat & Laporan** (rekap VALID + ekspor CSV + panduan pemilahan 9 kelas) |

---

## 3. Urutan 9 Kelas Tetap (Kontrak Indeks)

Urutan indeks mengikuti urutan abjad nama folder dan wajib konsisten di dataset, model, dan API:

| Indeks | Nama Kelas | Kategori Pemilahan (Demo) |
| :---: | --- | --- |
| 0 | `battery` | B3 (Merah / Dropbox B3) |
| 1 | `cardboard` | Anorganik — Kertas & Kardus (Biru) |
| 2 | `glass` | Anorganik — Kaca (Kuning) |
| 3 | `metal` | Anorganik — Logam/Kaleng (Kuning) |
| 4 | `organic` | Organik (Hijau) |
| 5 | `paper` | Anorganik — Kertas (Biru) |
| 6 | `plastic` | Anorganik — Plastik (Kuning) |
| 7 | `textile` | Anorganik — Tekstil (Kuning / Dropbox Tekstil) |
| 8 | `trash` | Residu (Abu-abu / TPA) |

---

## 4. Ringkasan Hasil Aktual Baseline E1

Sumber data: `results/experiments.csv` dan `results/eval/E1_val/metrics.json` (run `E1_yolov8n-cls_224_baseline`, `yolov8n-cls`, `imgsz=224`, `epochs=50`, `batch=32`, `seed=42`, waktu latih `55,42` menit).

### 4.1 Metrik Ringkas (Validation Set — 4.597 Gambar)

| Metrik | Hasil Aktual Baseline E1 | Target Minimum (`AGENTS.md`) | Target Baik (`AGENTS.md`) | Status |
| --- | :---: | :---: | :---: | :---: |
| Validation Accuracy (`val_acc`) | **95,93%** (`0.959321`) | ≥ 85% *(target test)* | ≥ 92% *(target test)* | Melampaui (pada `val`) |
| Validation Macro-F1 (`val_macro_f1`) | **0,9477** (`0.947748`) | ≥ 0,83 | ≥ 0,90 | Melampaui (pada `val`) |
| F1 Kelas Terendah (`min_class_f1`) | **0,8884** (`trash`) | ≥ 0,70 | ≥ 0,80 | Melampaui (pada `val`) |
| Jumlah Kesalahan (`val`) | 187 / 4.597 gambar | — | — | — |
| Waktu Inferensi ONNX (CPU, dummy 1×3×224×224) | **8,30 ms** | < 200 ms | < 100 ms | Melampaui |
| Test Set Accuracy & Macro-F1 | **`null`** *(terkunci)* | ≥ 85% / ≥ 0,83 | ≥ 92% / ≥ 0,90 | Belum dijalankan |
| Akurasi Foto Dunia Nyata (`data/realworld/`) | **`null`** | ≥ 65% | ≥ 80% | Belum dijalankan |

> **Catatan Kejujuran Evaluasi:** Sesuai kontrak `AGENTS.md`, split **test set** (4.597 gambar) tetap dikunci dan hanya dievaluasi satu kali setelah model final ditetapkan. Nilai `test_accuracy`, `test_macro_f1`, dan uji `realworld` tetap `null` sampai tahap evaluasi final dijalankan.

### 4.2 Performa Per Kelas Baseline E1 (`val`)

| Kelas | Precision | Recall | F1-Score | Support |
| --- | :---: | :---: | :---: | :---: |
| `battery` | 0,9744 | 0,9694 | 0,9719 | 196 |
| `cardboard` | 0,9424 | 0,9592 | 0,9507 | 392 |
| `glass` | 0,9604 | 0,9622 | 0,9613 | 555 |
| `metal` | 0,9176 | 0,9408 | 0,9291 | 355 |
| `organic` | 0,9677 | 0,9809 | 0,9743 | 367 |
| `paper` | 0,9271 | 0,9509 | 0,9389 | 428 |
| `plastic` | 0,9357 | 0,9167 | 0,9261 | 492 |
| `textile` | 0,9898 | 0,9885 | 0,9892 | 1.569 |
| `trash` | 0,9283 | 0,8519 | **0,8884** | 243 |
