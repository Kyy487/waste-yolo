# Waste Classification with YOLO-cls (MWCD)

Sistem klasifikasi 9 kelas sampah berbasis **YOLO mode classify (`yolov8n-cls`)** dengan transfer learning pada *Merged Waste Classification Dataset (MWCD)*, praproses OpenCV, layanan inferensi **FastAPI `/v1`** (ONNX Runtime CPU), dan antarmuka web **Sortix** (React + Vite). Proyek ini bukan object detection dan tidak memakai layanan AI pihak ketiga.

## Tampilan Web (Sortix)

| Overview | About |
| --- | --- |
| ![Overview](docs/images/overview.png) | ![About](docs/images/about.png) |

| Kategori | Tim |
| --- | --- |
| ![Kategori](docs/images/kategori.png) | ![Tim](docs/images/tim.png) |

## Cara Cepat Menjalankan (Tanpa Training Ulang)

> **Cukup CPU biasa.** Tidak perlu mengunduh dataset 35 ribu gambar dan tidak perlu training ulang, cukup pakai file **`models/model.onnx`** hasil pelatihan Baseline E1.

1. **Siapkan `.venv` (Python 3.11 / 3.12) & pasang library:**
   ```powershell
   py -3.11 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
2. **Salin model:** letakkan file `model.onnx` (dibagikan tim karena di-ignore Git) ke `models/model.onnx`.
3. **Terminal 1 - Jalankan API FastAPI `/v1`:**
   ```powershell
   uvicorn src.api.main:app --reload --port 8000
   ```
4. **Terminal 2 - Jalankan Frontend Sortix:**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Frontend memanggil API lokal (`http://localhost:8000` secara default, bisa diatur lewat `VITE_API_BASE_URL`).

5. **(Opsional) Terminal 2 alternatif - Jalankan Demo Streamlit:**
   ```powershell
   streamlit run app/streamlit_app.py
   ```

Panduan lengkap langkah demi langkah (termasuk opsi re-training dari nol) ada di [`docs/setup-and-run.md`](docs/setup-and-run.md).

## Dokumentasi Proyek

| Dokumen | Isi |
| --- | --- |
| [`docs/PANDUAN_MENJALANKAN.md`](docs/PANDUAN_MENJALANKAN.md) | Panduan cepat (bahasa pemula): cara menjalankan API + Streamlit langkah demi langkah |
| [`docs/setup-and-run.md`](docs/setup-and-run.md) | Panduan instalasi teknis + opsi re-training/evaluasi |
| [`docs/architecture.md`](docs/architecture.md) | Arsitektur end-to-end, peta file `src/` & `app/`, dan hasil aktual Baseline E1 |
| [`docs/api_contract.md`](docs/api_contract.md) | Spesifikasi 5 endpoint FastAPI `/v1`, skema JSON, dan format error seragam |
| [`docs/realtime-camera.md`](docs/realtime-camera.md) | Panduan fitur Kamera Real-time (Live OpenCV vs Snapshot), validasi 70%, panduan 9 kelas, & ekspor CSV |
| [`docs/git-workflow.md`](docs/git-workflow.md) | Alur branch, commit, pull request, dan daftar file yang tidak di-commit |
| [`docs/troubleshooting.md`](docs/troubleshooting.md) | Solusi masalah umum (Python 3.13 vs 3.11, `pytest`, `ExecutionPolicy`, `503 MODEL_NOT_LOADED`, webcam) |
| [`AGENTS.md`](AGENTS.md) | Sumber kebenaran kontrak proyek, aturan kerja, dan Definition of Done |
| [`docs/RANCANGAN.md`](docs/RANCANGAN.md) | Dokumen rancangan awal & pembagian peran tim |
| [`docs/RANCANGAN_REALTIME.md`](docs/RANCANGAN_REALTIME.md) | Rancangan fitur kamera real-time |

## Status & Hasil Aktual Baseline E1

Pipeline data, training Baseline E1, evaluasi + ekspor ONNX, API FastAPI `/v1`, frontend Sortix (Overview/About/Kategori/Tim), dan demo Streamlit sudah diimplementasikan.

- **Dataset olahan:** 35.168 gambar mentah -> **30.644 gambar bersih** setelah deduplikasi perceptual hash (split stratified 70/15/15 seed `42`: train 21.450, val 4.597, test 4.597).
- **Baseline E1 (`E1_yolov8n-cls_224_baseline`, 50 epoch, `val` 4.597 gambar):**
  - `val_acc`: **95,93%** (`0.959321`)
  - `val_macro_f1`: **0,9477** (`0.947748`)
  - `min_class_f1`: **0,8884** (kelas terendah: `trash`)
  - Inferensi ONNX (CPU): **8,30 ms** (`1x3x224x224` -> `1x9`)
- **Evaluasi final:** `test` set (terkunci) dan uji `realworld` masih **`null`** hingga pemilihan model final.
- **Catatan:** halaman Dashboard masih tahap lanjutan (belum final).

## Verifikasi Lokal

```powershell
ruff check .
black --check .
python -m pytest -q
cd frontend; npm run build
```

## Struktur Singkat

```text
configs/   konfigurasi YAML (data.yaml, train.yaml, api.yaml)
data/      dataset mentah, olahan, dan foto dunia nyata (tidak di-commit)
src/       pipeline data, training, evaluasi/ONNX, API FastAPI v1, utilitas
app/       demo Streamlit (Upload, Kamera Real-time, Panduan Pemilahan, Riwayat CSV)
frontend/  web Sortix (React + Vite + TypeScript + Tailwind) yang memanggil API /v1
models/    model.onnx, best.pt, model_card.json (bobot tidak di-commit)
results/   experiments.csv, data_audit.csv, grafik, evaluasi
tests/     unit test & kontrak API (pytest)
docs/      dokumentasi teknis, kontrak API, panduan setup, troubleshooting
```

## Kontrak Ringkas

Urutan 9 kelas tetap (abjad): `battery`, `cardboard`, `glass`, `metal`, `organic`, `paper`, `plastic`, `textile`, `trash`. API memakai prefix `/v1` dengan endpoint `/health`, `/classes`, `/model`, `/predict`, dan `/predict/batch`. Detail lengkap ada di [`docs/api_contract.md`](docs/api_contract.md) dan [`AGENTS.md`](AGENTS.md).

## Sitasi Dataset

Israt Jahan, Sanjida Tasneem, Fahmida Rifha. *Merged Waste Classification Dataset (MWCD)*. Mendeley Data, V1. DOI: 10.17632/x863v66fv3.1. Lisensi CC BY 4.0.
