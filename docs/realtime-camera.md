# Panduan Fitur Kamera Real-time & Demo Streamlit

Dokumen ini menjelaskan cara kerja demo real-time di [`app/streamlit_app.py`](../app/streamlit_app.py).

> **Catatan:** Streamlit tidak memuat model AI sendiri. Gambar/frame dikirim ke `POST /v1/predict` di FastAPI ([`src/api/main.py`](../src/api/main.py)).

## Mode Kamera

| Mode | Sumber | Cara Kerja |
| --- | --- | --- |
| **Live Streaming Otomatis (Webcam)** | OpenCV (`cv2.VideoCapture`) | Frame dibaca berulang, dikirim ke API, lalu UI menampilkan prediksi, status, top-k, dan panduan pemilahan. |
| **Ambil Foto Sekali (Snapshot)** | `st.camera_input` | Foto diambil sekali, dikirim ke API, lalu hasil ditampilkan. |

## Validasi

- Slider **Ambang Batas Validasi (%)** default `70%` (rentang 50–95%).
- `confidence > threshold` → **VALID** dan dicatat ke riwayat.
- `confidence <= threshold` → **TIDAK VALID** dan tidak dicatat.

## Riwayat & CSV

Deteksi VALID disimpan di `st.session_state["detection_history"]` selama sesi aktif. Tombol **Download Laporan Monitoring (CSV)** mengekspor kolom: `Waktu`, `Sumber`, `Jenis Sampah`, `Kategori`, `Tempat Sampah`, `Confidence (%)`, `Inferensi (ms)`.

## Catatan

- Proyek ini **klasifikasi gambar**, bukan object detection.
- Demo tidak menggambar bounding box.
