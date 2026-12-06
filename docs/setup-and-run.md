# Panduan Instalasi & Menjalankan Aplikasi

> **PENTING (Untuk Menjalankan di Laptop Teman / Demo):**
> Anda **TIDAK perlu mengunduh dataset MWCD (35.168 gambar)** dan **TIDAK perlu melakukan training ulang**.
> Anda juga **TIDAK membutuhkan GPU NVIDIA** — cukup laptop/PC dengan **CPU biasa** dan file **`models/model.onnx`** hasil pelatihan Baseline E1.

---

## Ringkasan File & Urutan Eksekusi

Berikut 4 file utama yang perlu disiapkan dan dijalankan secara berurutan untuk menjalankan aplikasi demo lengkap:

| Urutan | File | Peran / Aksi | Perintah / Cara |
| :---: | --- | --- | --- |
| 1 | `requirements.txt` | Memasang seluruh library Python ke `.venv` (Python 3.11 / 3.12) | `pip install -r requirements.txt` |
| 2 | `models/model.onnx` | Model YOLO-cls hasil training Baseline E1 (dibagikan via WA/Google Drive karena di-ignore Git) | Salin manual ke folder `models/model.onnx` |
| 3 | `src/api/main.py` | Menjalankan server inferensi FastAPI `/v1` (**Terminal 1**) | `uvicorn src.api.main:app --reload --port 8000` |
| 4 | `app/streamlit_app.py` | Menjalankan antarmuka demo Streamlit + kamera real-time (**Terminal 2**) | `streamlit run app/streamlit_app.py` |

---

## 1. Prasyarat

- **Python 3.11 atau 3.12** (hindari Python 3.13 karena beberapa wheel dependency belum kompatibel; lihat [Troubleshooting](troubleshooting.md)).
- **Git** (untuk clone repository).
- **File `models/model.onnx`** (~5,5 MB) yang dibagikan oleh tim via WhatsApp/Google Drive.
- **CPU biasa** (ONNX Runtime berjalan di CPU dalam ~8,3 ms per gambar; tidak perlu GPU/CUDA).
- **Webcam** (opsional, hanya untuk tab **Kamera Real-time** di Streamlit).

---

## 2. Langkah Cepat Menjalankan (Tanpa Training Ulang)

### Langkah 1 — Clone Repository & Siapkan `.venv`

Buka **PowerShell** di folder tujuan Anda:

```powershell
git clone https://github.com/Kyy487/waste-yolo.git
cd waste-yolo
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

> Jika muncul error `ExecutionPolicy` saat menjalankan `Activate.ps1`, lihat solusi di [`docs/troubleshooting.md`](troubleshooting.md).

Untuk Linux/macOS:

```bash
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Langkah 2 — Letakkan File `models/model.onnx`

Karena file `.onnx` dan `.pt` diabaikan oleh `.gitignore`, file model tidak ikut terunduh saat `git clone`.

1. Unduh file `model.onnx` yang dibagikan tim via WA/Drive.
2. Letakkan di dalam folder `models/` sehingga lokasinya persis:

```text
waste-yolo/
└── models/
    ├── .gitkeep
    └── model.onnx   <-- letakkan di sini
```

*(Opsional)* Jika tim juga membagikan `models/model_card.json`, letakkan di folder `models/` yang sama agar metadata & metrik tampil di `/v1/model` dan sidebar Streamlit.

### Langkah 3 — Jalankan Server API FastAPI (Terminal 1)

Di terminal pertama (pastikan `.venv` aktif dan posisi folder di root `waste-yolo/`):

```powershell
uvicorn src.api.main:app --reload --port 8000
```

Tunggu hingga muncul log bahwa model berhasil dimuat (`Loaded ONNX model from ...`) dan server berjalan di `http://127.0.0.1:8000`.

- Cek cepat di browser:
  - Health check: `http://127.0.0.1:8000/v1/health` → pastikan `"model_loaded": true`.
  - Dokumentasi interaktif (Swagger): `http://127.0.0.1:8000/docs`.

### Langkah 4 — Jalankan Demo Streamlit (Terminal 2)

Buka **terminal kedua**, aktifkan `.venv`, lalu jalankan:

```powershell
.\.venv\Scripts\Activate.ps1
streamlit run app/streamlit_app.py
```

Browser akan otomatis membuka `http://localhost:8501`. Fitur yang tersedia di demo:
- **Sidebar:** Status koneksi API (`/v1/health`), metadata model (`/v1/model`), slider **Ambang Batas Validasi (%)** (default `70%`), dan slider **Jumlah Top-K** (`1–9`).
- **Tab 1 — Unggah Gambar:** Upload gambar JPG/PNG (maks. 5 MB), deteksi kotak objek otomatis, hasil prediksi, panduan pemilahan 9 kelas sampah, dan grafik Top-K confidence.
- **Tab 2 — Kamera Real-time:**
  - *Live Streaming Otomatis (Webcam)* via OpenCV dengan kotak deteksi otomatis, opsi *Fokus Kotak Objek*, dan pilihan *Index Kamera*.
  - *Ambil Foto Sekali (Snapshot)* via `st.camera_input`.
- **Tab 3 — Riwayat & Laporan:** Rekapitulasi deteksi berstatus VALID, distribusi kelas, log deteksi sesi, dan tombol unduh CSV.

---

## 3. Verifikasi Kode & Unit Test (Opsional)

Untuk memastikan lingkungan lokal sehat:

```powershell
ruff check .
black --check .
python -m pytest -q
```

---

## 4. Opsional: Re-training & Evaluasi dari Nol

> Bagian ini **HANYA diperlukan jika Anda ingin melatih ulang model dari awal** (bukan untuk sekadar menjalankan demo).

### 4.1 Siapkan Dataset MWCD

1. Unduh *Merged Waste Classification Dataset (MWCD)* dari Mendeley Data (DOI: `10.17632/x863v66fv3.1`, lisensi CC BY 4.0).
2. Ekstrak 9 folder kelas (`battery`, `cardboard`, `glass`, `metal`, `organic`, `paper`, `plastic`, `textile`, `trash`) ke `data/raw/`.
3. Jalankan pipeline praproses (audit, deduplikasi perceptual hash, resize 224×224 RGB letterbox, split stratified 70/15/15 seed `42`):

```powershell
python -m src.data.prepare_data --config configs/data.yaml --root .
```

### 4.2 Training Model YOLO-cls

- **Smoke test cepat** (1 epoch, 0,5% data, tanpa menulis `results/experiments.csv`):

```powershell
python -m src.train.train --config configs/train.yaml --root . --run-id E0_smoke_yolov8n-cls_224 --epochs 1 --fraction 0.005 --batch 8 --no-record
```

- **Training Baseline E1 penuh** (`yolov8n-cls`, 50 epoch, `imgsz=224`, `batch=32`, `seed=42` — disarankan menggunakan GPU; butuh konfirmasi Project Lead jika training panjang):

```powershell
python -m src.train.train --config configs/train.yaml --root .
```

### 4.3 Evaluasi & Ekspor ke ONNX

Jalankan evaluasi pada split `val` (split `test` dikunci hingga pemilihan model final) sekaligus mengekspor `models/model.onnx`:

```powershell
python -m src.eval.evaluate --weights runs/classify/E1_yolov8n-cls_224_baseline/weights/best.pt --split val --output-dir results/eval/E1_val --export-onnx
```

Tambahkan `--overwrite-onnx` hanya jika Anda sengaja ingin mengganti `models/model.onnx` yang sudah ada.
