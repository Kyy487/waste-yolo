# Troubleshooting (Solusi Masalah Umum)

Daftar kendala yang paling sering ditemui saat memasang dan menjalankan proyek ini di Windows/PowerShell beserta solusinya.

---

## 1. Error saat `pip install -r requirements.txt` di Python 3.13

**Gejala:** Instalasi `numpy==1.26.4`, `onnxruntime`, atau `opencv-python-headless` gagal build wheel saat memakai **Python 3.13**.

**Penyebab:** Dependency yang dikunci di `requirements.txt` menargetkan Python **3.10–3.12** (disarankan **Python 3.11** atau **3.12**).

**Solusi:**
1. Pasang Python 3.11 (misalnya dari python.org).
2. Hapus `.venv` lama yang memakai 3.13, lalu buat ulang dengan Python 3.11:
   ```powershell
   py -3.11 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```
3. Cek versi Python di dalam `.venv`: `python --version` → pastikan `Python 3.11.x` atau `3.12.x`.

---

## 2. PowerShell Menolak `Activate.ps1` (`ExecutionPolicy`)

**Gejala:**
```text
.\.venv\Scripts\Activate.ps1 cannot be loaded because running scripts is disabled on this system.
```

**Solusi:** Izinkan eksekusi skrip lokal untuk user saat ini (cukup sekali):
```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```
Lalu aktifkan ulang virtual environment:
```powershell
.\.venv\Scripts\Activate.ps1
```

---

## 3. `ModuleNotFoundError: No module named 'src'` saat Menjalankan `pytest`

**Gejala:** Menjalankan `pytest -q` langsung memunculkan `ModuleNotFoundError: No module named 'src'` di Windows.

**Penyebab:** Perintah `pytest.exe` tidak selalu menambahkan direktori kerja saat ini (`.`) ke `sys.path`.

**Solusi:** Selalu jalankan `pytest` lewat modul Python dari root repository (`waste-yolo/`):
```powershell
python -m pytest -q
```

*(Catatan: Warning `PyparsingDeprecationWarning` dari `matplotlib` adalah bawaan library dan tidak menggagalkan test.)*

---

## 4. API Mengembalikan `503 MODEL_NOT_LOADED` atau Sidebar Menampilkan *"Model belum dimuat"*

**Gejala:**
- `GET /v1/health` menampilkan `"model_loaded": false`.
- `POST /v1/predict` mengembalikan HTTP `503` dengan kode `MODEL_NOT_LOADED`.

**Penyebab:** File `models/model.onnx` belum disalin ke folder `models/` (karena `*.onnx` di-ignore oleh Git).

**Solusi:**
1. Dapatkan file `model.onnx` hasil training Baseline E1 dari tim (WA/Drive).
2. Letakkan di `waste-yolo/models/model.onnx`.
3. Restart server API (`Ctrl+C` lalu jalankan lagi `uvicorn src.api.main:app --reload --port 8000`).
4. Cek `http://127.0.0.1:8000/v1/health` → pastikan `"model_loaded": true`.

---

## 5. Streamlit Menampilkan *"Tidak dapat terhubung ke API"*

**Gejala:** Sidebar Streamlit berwarna merah: `Tidak dapat terhubung ke API di http://127.0.0.1:8000.`

**Solusi:**
1. Pastikan **Terminal 1** (`uvicorn src.api.main:app --reload --port 8000`) sudah aktif dan tidak tertutup.
2. Pastikan kolom **API Base URL** di sidebar Streamlit cocok dengan alamat & port `uvicorn` (default: `http://127.0.0.1:8000`).

---

## 6. Webcam Real-time Tidak Terbuka / Blank

**Gejala:** Di tab **Kamera Real-time**:
- Mode *Live Streaming Otomatis*: muncul pesan `"Tidak dapat membuka webcam..."`
- Mode *Snapshot*: browser tidak menampilkan preview kamera.

**Solusi:**
1. **Izin Kamera Windows:** Buka *Settings → Privacy & security → Camera*, aktifkan **Camera access** dan **Let desktop apps access your camera**.
2. **Izin Kamera Browser (untuk mode Snapshot):** Klik ikon gembok/kamera di address bar browser (`localhost:8501`) → pilih **Allow**.
3. **Kamera sedang dipakai aplikasi lain:** Tutup Zoom, Google Meet, OBS, atau tab browser lain yang sedang menggunakan webcam.
4. **Ganti Index Kamera:** Jika laptop punya kamera virtual (misalnya OBS Virtual Camera / DroidCam), coba ubah **Index Kamera** di tab Live Streaming dari `0` ke `1` atau `2`.

---

## 7. `black --check .` Menampilkan Pesan `Skipping .ipynb files`

**Gejala:**
```text
Skipping .ipynb files as Jupyter dependencies are not installed.
```

**Penjelasan:** Aman diabaikan. Notebook di `notebooks/` hanya untuk eksplorasi dan bukan sumber logika utama; seluruh file `.py` tetap diperiksa penuh oleh `black`.
