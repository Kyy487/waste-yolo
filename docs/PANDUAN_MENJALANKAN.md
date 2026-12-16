# Panduan Menjalankan Project (Demo Klasifikasi Sampah)

Dokumen ini menjelaskan cara menjalankan demo project **waste-yolo** dari nol sampai bisa dipakai.
Project ini adalah **klasifikasi gambar** (1 gambar = 1 label dari 9 kelas sampah), **bukan deteksi objek/bounding box**.

## Yang perlu dipahami dulu

Aplikasi ini terdiri dari 2 proses yang berjalan bersamaan:

| Proses | Fungsi | Port |
| --- | --- | --- |
| API FastAPI (`src/api/main.py`) | Memuat model ONNX dan melayani prediksi | `8000` |
| UI Streamlit (`app/streamlit_app.py`) | Tampilan web (upload/kamera/riwayat) | `8501` |

Streamlit **tidak memuat model sendiri**. Streamlit mengirim gambar ke API, lalu menampilkan hasil JSON dari API.

Yang **wajib aktif** saat demo:
1. File model `models/model.onnx` ada.
2. Virtual environment `.venv` aktif.
3. Terminal 1 menjalankan API (port 8000).
4. Terminal 2 menjalankan Streamlit (port 8501).
5. Webcam hanya wajib jika pakai fitur Kamera Real-time.

> Tidak perlu download dataset MWCD dan tidak perlu training ulang untuk menjalankan demo.
> Tidak perlu GPU/CUDA; inferensi ONNX berjalan di CPU.

---

## 1. Prasyarat

- Python **3.11 atau 3.12** (disarankan; repo ini diuji dengan Python 3.12).
- Git.
- File `models/model.onnx` (model hasil training, dibagikan terpisah karena tidak ikut di-commit).
- (Opsional) Webcam untuk tab Kamera.

Struktur minimum yang dibutuhkan:

```text
waste-yolo/
├── .venv/                  # virtual environment
├── models/
│   ├── model.onnx          # WAJIB (dari tim)
│   └── model_card.json     # metadata model (sudah ada di repo)
├── configs/
│   ├── api.yaml
│   └── data.yaml
├── app/streamlit_app.py
└── src/api/main.py
```

---

## 2. Setup (sekali saja)

Buka PowerShell:

```powershell
git clone https://github.com/Kyy487/waste-yolo.git
cd waste-yolo
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Jika `Activate.ps1` diblokir (ExecutionPolicy), jalankan:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Lalu aktifkan lagi:

```powershell
.\.venv\Scripts\Activate.ps1
```

Tanda venv aktif: prompt diawali `(.venv)`.

### Catatan penting soal venv
- Pastikan yang aktif adalah `.venv` (bukan `.venv-1` atau nama lain).
- Kalau muncul `No module named streamlit` / `uvicorn`, hampir pasti venv yang aktif salah atau dependency belum terpasang di venv itu.
- Alternatif tanpa aktivasi: pakai Python venv langsung, contoh:
  `& "C:\waste-yolo\.venv\Scripts\python.exe" -m uvicorn ...`

---

## 3. Taruh file model

File `.onnx` tidak ikut ke Git. Salin file model yang dibagikan tim ke:

```text
C:\waste-yolo\models\model.onnx
```

Cek:

```powershell
Get-ChildItem .\models
```

Harus terlihat `model.onnx`.

---

## 4. Jalankan API (Terminal 1)

Buka PowerShell **Terminal 1**:

```powershell
cd C:\waste-yolo
.\.venv\Scripts\Activate.ps1
python -m uvicorn src.api.main:app --reload --port 8000
```

Tunggu sampai log menunjukkan:
- `Loaded ONNX model from ...\models\model.onnx`
- `Uvicorn running on http://127.0.0.1:8000`

### Cek API sudah benar
Buka di browser:
- `http://127.0.0.1:8000/v1/health` -> harus `{"status":"ok","model_loaded":true,"api_version":"v1"}`
- `http://127.0.0.1:8000/v1/classes` -> daftar 9 kelas
- `http://127.0.0.1:8000/docs` -> Swagger (bisa coba upload gambar ke `/v1/predict`)

Jika `model_loaded` `false`, berarti `models/model.onnx` belum ada / path salah.

> Biarkan Terminal 1 tetap terbuka selama demo.

---

## 5. Jalankan UI Streamlit (Terminal 2)

Buka PowerShell **Terminal 2** (terminal baru, jangan tutup Terminal 1):

```powershell
cd C:\waste-yolo
.\.venv\Scripts\Activate.ps1
python -m streamlit run app/streamlit_app.py
```

Browser akan membuka:
- `http://localhost:8501`

Jika API berjalan di alamat lain, set sebelum menjalankan Streamlit:

```powershell
$env:WASTE_API_BASE_URL = "http://127.0.0.1:8000"
python -m streamlit run app/streamlit_app.py
```

---

## 6. Cara pakai demonya

1. **Sidebar**: cek status API/model. Atur ambang batas validasi (default 70%) dan Top-K.
2. **Tab "Unggah Gambar"**: upload JPG/PNG (maks 5 MB) -> klik prediksi -> lihat kelas, confidence, top-k, dan panduan pemilahan.
3. **Tab "Kamera Real-time"**:
   - *Live (OpenCV)*: membaca webcam terus-menerus dan mengirim frame ke API.
   - *Snapshot*: ambil 1 foto dari kamera browser.
4. **Tab "Riwayat & Laporan"**: hasil valid tersimpan di sesi, bisa diunduh sebagai CSV.

Catatan: hasil "VALID" berarti confidence > ambang batas yang dipilih. Ini bukan jaminan benar 100%, hanya indikator keyakinan model.

---

## 7. Cara berhenti

- Di Terminal 2 (Streamlit): tekan `Ctrl + C`
- Di Terminal 1 (API): tekan `Ctrl + C`

---

## 8. Troubleshooting (masalah umum)

| Gejala | Penyebab umum | Solusi |
| --- | --- | --- |
| `Activate.ps1 cannot be loaded` | ExecutionPolicy Windows memblokir script | Jalankan `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` lalu aktifkan ulang |
| `No module named streamlit` / `uvicorn` | Venv salah (`.venv-1`) atau dependency belum terpasang | Aktifkan `.venv` yang benar, lalu `python -m pip install -r requirements.txt` |
| `/v1/health` menunjukkan `model_loaded: false` | `models/model.onnx` belum ada/salah nama | Pastikan file ada di `C:\waste-yolo\models\model.onnx` |
| Streamlit: "API tidak terhubung" / 503 | API belum jalan | Jalankan Terminal 1 dulu, cek `http://127.0.0.1:8000/v1/health` |
| `Address already in use` port 8000/8501 | Port dipakai proses lama | Tutup proses lama, atau pakai port lain (`--port 8001` / `--server.port 8502`) dan sesuaikan URL |
| Kamera tidak muncul | Webcam dipakai aplikasi lain / izin browser | Tutup aplikasi kamera lain, izinkan akses kamera |
| Hasil prediksi terasa salah | Foto blur/gelap/banyak objek/latar beda dari dataset | Pakai foto lebih jelas, 1 objek dominan; ingat ini klasifikasi (bukan deteksi objek) |

---

## 9. (Opsional) Verifikasi kode

```powershell
.\.venv\Scripts\Activate.ps1
python -m ruff check .
python -m black --check .
python -m pytest -q
```

## 10. (Opsional) Training/evaluasi ulang

Tidak diperlukan untuk demo. Jika ingin re-training/evaluasi, lihat:
- `docs/setup-and-run.md` (detail teknis + re-training)
- `README.md`
- `AGENTS.md` (aturan project)

Perintah ringkas:
- Siapkan data: `python -m src.data.prepare_data --config configs/data.yaml --root .`
- Training: `python -m src.train.train --config configs/train.yaml --root .`
- Evaluasi/export ONNX: `python -m src.eval.evaluate --weights <best.pt> --split val --output-dir results/eval/E1_val --export-onnx`
