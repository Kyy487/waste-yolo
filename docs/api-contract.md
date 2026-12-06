# Kontrak API Inferensi (FastAPI `/v1`)

Dokumen ini mendokumentasikan 5 endpoint pada layanan inferensi di [`src/api/main.py`](../src/api/main.py) dan skema Pydantic di [`src/api/schemas.py`](../src/api/schemas.py), mengacu pada `AGENTS.md` bagian 8 dan [`configs/api.yaml`](../configs/api.yaml).

---

## 1. Informasi Dasar

| Item | Nilai |
| --- | --- |
| Base URL (lokal) | `http://127.0.0.1:8000` (atau `http://localhost:8000`) |
| Prefix versi | `/v1` |
| Format respons | `application/json` (UTF-8) |
| Upload gambar | `multipart/form-data` (JPG/JPEG/PNG, maks. `5 MB`) |
| Dokumentasi interaktif | `/docs` (Swagger UI) & `/openapi.json` |
| Privasi | Gambar pengguna **tidak disimpan** ke disk (`store_images: false`) |

---

## 2. Ringkasan Endpoint

| Method | Path | Fungsi |
| --- | --- | --- |
| `GET` | `/v1/health` | Mengecek status layanan dan apakah `models/model.onnx` sudah dimuat |
| `GET` | `/v1/classes` | Mengembalikan daftar 9 kelas sampah beserta indeks tetapnya (`0–8`) |
| `GET` | `/v1/model` | Mengembalikan metadata model aktif dari `models/model_card.json` (atau default aman) |
| `POST` | `/v1/predict` | Memprediksi 1 gambar sampah (`file`, opsional query `top_k`) |
| `POST` | `/v1/predict/batch` | Memprediksi 1–16 gambar sekaligus (`files`, opsional query `top_k`) |

---

## 3. Detail Setiap Endpoint

### 3.1 `GET /v1/health` → `200 OK`

Mengecek kesiapan server dan status pemuatan model ONNX. Tetap mengembalikan `200 OK` meski model belum dimuat (`"model_loaded": false`).

**Contoh respons:**
```json
{
  "status": "ok",
  "model_loaded": true,
  "api_version": "v1"
}
```

### 3.2 `GET /v1/classes` → `200 OK`

Mengembalikan 9 kelas dalam urutan abjad tetap sesuai `configs/data.yaml`.

**Contoh respons:**
```json
{
  "classes": [
    {"index": 0, "name": "battery"},
    {"index": 1, "name": "cardboard"},
    {"index": 2, "name": "glass"},
    {"index": 3, "name": "metal"},
    {"index": 4, "name": "organic"},
    {"index": 5, "name": "paper"},
    {"index": 6, "name": "plastic"},
    {"index": 7, "name": "textile"},
    {"index": 8, "name": "trash"}
  ]
}
```

### 3.3 `GET /v1/model` → `200 OK`

Membaca metadata dari `models/model_card.json` bila tersedia; jika belum ada, mengembalikan nilai default aman dengan `metrics` tetap `null`.

**Contoh respons:**
```json
{
  "name": "waste-yolo-cls",
  "version": "1.0.0",
  "architecture": "yolov8n-cls",
  "input_size": 224,
  "num_classes": 9,
  "format": "onnx",
  "trained_on": "MWCD v1",
  "metrics": {
    "test_accuracy": null,
    "test_macro_f1": null
  }
}
```

### 3.4 `POST /v1/predict` → `200 OK`

Memprediksi satu gambar menggunakan praproses OpenCV (`224×224` letterbox RGB) dan ONNX Runtime CPU.

- **Form field:** `file` (wajib, `.jpg` / `.jpeg` / `.png`, maks. `5 MB`)
- **Query opsional:** `top_k` (integer `1–9`, default `3`)

**Contoh `curl`:**
```bash
curl -X POST "http://127.0.0.1:8000/v1/predict?top_k=3" \
  -F "file=@contoh_botol.jpg"
```

**Contoh respons:**
```json
{
  "predicted_class": "plastic",
  "confidence": 0.931245,
  "top_k": [
    {"class": "plastic", "confidence": 0.931245},
    {"class": "glass", "confidence": 0.04112},
    {"class": "metal", "confidence": 0.01543}
  ],
  "inference_ms": 12.4,
  "model_version": "1.0.0"
}
```

> Nilai `confidence` berada di rentang `[0, 1]`, `top_k` terurut menurun, dan total probabilitas 9 kelas berjumlah `1.0` (±0,001).

### 3.5 `POST /v1/predict/batch` → `200 OK`

Memprediksi beberapa gambar dalam satu request.

- **Form field:** `files` (wajib, `1–16` gambar)
- **Query opsional:** `top_k` (integer `1–9`, default `3`)
- **Perilaku kegagalan parsial:** Jika 1 file di dalam batch rusak/terlalu besar/format salah, posisi file tersebut berisi objek `error` seragam sementara file lain tetap diproses.

**Contoh respons (dengan 1 file valid & 1 file rusak):**
```json
{
  "results": [
    {
      "filename": "a.jpg",
      "predicted_class": "paper",
      "confidence": 0.8842,
      "top_k": [{"class": "paper", "confidence": 0.8842}]
    },
    {
      "filename": "rusak.jpg",
      "error": {
        "code": "INVALID_IMAGE",
        "message": "File bukan gambar yang valid.",
        "details": null
      }
    }
  ],
  "inference_ms": 28.6,
  "model_version": "1.0.0"
}
```

---

## 4. Format Error Seragam

Seluruh error API menggunakan amplop JSON berikut (tidak pernah membocorkan stack trace atau path server):

```json
{
  "error": {
    "code": "INVALID_IMAGE",
    "message": "File bukan gambar yang valid.",
    "details": null
  }
}
```

| HTTP Status | `error.code` | Penyebab |
| :---: | --- | --- |
| `400` | `INVALID_IMAGE` | File kosong, rusak, atau gagal di-decode OpenCV sebagai gambar |
| `400` | `INVALID_PARAMETER` | `top_k` di luar rentang `1–9`, atau jumlah `files` batch di luar `1–16` |
| `413` | `FILE_TOO_LARGE` | Ukuran file melebihi `max_upload_mb` (`5 MB`) |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | Format/ekstensi selain `.jpg`, `.jpeg`, `.png` |
| `422` | `VALIDATION_ERROR` | Field wajib (`file` / `files`) tidak dikirim |
| `500` | `INTERNAL_ERROR` | Kesalahan internal tak terduga pada server |
| `503` | `MODEL_NOT_LOADED` | `models/model.onnx` belum ada atau gagal dimuat saat startup |

---

## 5. Verifikasi Kontrak API

Kontrak di atas diuji otomatis melalui [`tests/test_api_contract.py`](../tests/test_api_contract.py):

```powershell
python -m pytest tests/test_api_contract.py -q
```
