# Panduan Fitur Kamera Real-time & Demo Streamlit

Dokumen ini menjelaskan cara kerja fitur real-time, deteksi kotak objek OpenCV, validasi confidence, panduan pemilahan 9 kelas, serta tab riwayat & ekspor CSV yang diimplementasikan di [`app/streamlit_app.py`](../app/streamlit_app.py).

> **Catatan Arsitektur:** Aplikasi Streamlit ini **tidak memuat model AI sendiri**. Setiap frame kamera atau gambar yang diunggah dikirim melalui HTTP ke endpoint `POST /v1/predict` pada server FastAPI ([`src/api/main.py`](../src/api/main.py)).

---

## 1. Dua Mode Kamera (Tab `📷 Kamera Real-time`)

Tab **Kamera Real-time** menyediakan 2 mode yang dapat dipilih lewat tombol radio:

| Mode | Sumber Kamera | Cara Kerja | Cocok Untuk |
| --- | --- | --- | --- |
| **Live Streaming Otomatis (Webcam)** | OpenCV (`cv2.VideoCapture`) di mesin lokal | Membaca frame webcam secara kontinu (~jeda `0,15` detik per siklus), mendeteksi kotak objek, mengirim frame (atau hasil crop kotak) ke `POST /v1/predict`, lalu menggambar kotak & label hasil prediksi secara langsung | Demo langsung di laptop/PC dengan webcam lokal |
| **Ambil Foto Sekali (Snapshot)** | `st.camera_input` (kamera browser) | Pengguna menekan *Take Photo*, foto dikirim satu kali ke `POST /v1/predict`, lalu ditampilkan bersama kotak deteksi, Top-K confidence, dan panduan pemilahan | Pengujian terkontrol satu objek atau saat OpenCV webcam tidak diinginkan |

---

## 2. Cara Kerja `detect_object_bbox` & Opsi **Fokus Kotak Objek**

Karena dataset MWCD hanya memiliki label klasifikasi (tanpa bounding box), kotak deteksi bergaya YOLO pada demo dibangun memakai computer vision klasik (OpenCV) agar objek sampah mudah difokuskan:

1. **Deteksi kontur objek (`detect_object_bbox`):**
   - Konversi frame ke grayscale lalu perhalus noise dengan `GaussianBlur (7×7)`.
   - Deteksi tepi memakai `Canny (40, 130)` dan gabungkan kontur terputus dengan morfologi *closing* (`15×15`).
   - Ambil kontur terluar (`findContours`), saring area yang terlalu kecil (`< 3%` luas frame) atau terlalu besar (`> 85%` luas frame).
   - Pilih kontur dengan skor tertinggi berdasarkan `area × center_weight` (memprioritaskan objek besar di sekitar tengah layar), lalu beri padding `15 px`.
   - **Fallback:** jika latar terlalu ramai/kurang kontras sehingga tidak ada kontur yang lolos, sistem otomatis memakai kotak fokus tengah berukuran `55% × 65%` dari frame.
2. **Opsi `🎯 Fokus Kotak Objek` (default: aktif):**
   - Saat **aktif**, hanya potongan area di dalam kotak `(x1, y1, x2, y2)` yang di-encode ke JPEG dan dikirim ke API `/v1/predict`. Ini mengurangi gangguan latar belakang (meja, tembok, tangan) pada akurasi klasifikasi.
   - Saat **nonaktif**, seluruh frame webcam dikirim utuh ke API, sementara kotak tetap digambar sebagai indikator visual.
3. **Visualisasi kotak (`draw_yolo_style_box`):**
   - Menggambar kotak dengan aksen sudut tebal dan label `<KELAS> <CONFIDENCE>% [VALID/TIDAK VALID]`.
   - Warna **hijau** jika status `VALID`, dan **merah** jika status `TIDAK VALID`.

---

## 3. Ambang Batas Validasi (`70%`)

Di sidebar terdapat slider **Ambang Batas Validasi (%)**:

- **Default:** `70%` (rentang `50%–95%`, kenaikan `5%`).
- **Aturan status:**
  - `confidence > threshold` → **`✅ STATUS: VALID`** (menampilkan panduan pemilahan dan dicatat ke tab Riwayat).
  - `confidence ≤ threshold` → **`❌ STATUS: TIDAK VALID`** (objek dianggap belum dikenali dengan pasti dan **tidak** dicatat ke Riwayat).

Aturan ini membantu mencegah latar kosong atau objek bukan sampah menghasilkan catatan palsu saat kamera menyala terus-menerus.

---

## 4. Pemilihan **Index Kamera**

Pada mode **Live Streaming Otomatis (Webcam)** tersedia input **Index Kamera** (`0` s.d. `5`, default `0`):

- **`0`:** Webcam bawaan laptop (default pada sebagian besar perangkat).
- **`1`, `2`, dst.:** Webcam eksternal USB atau kamera virtual (misalnya OBS Virtual Camera / DroidCam).
- Jika muncul pesan *"Tidak dapat membuka webcam"*, pastikan aplikasi lain (Zoom/Meet/OBS) tidak sedang memakai kamera, cek izin kamera Windows, atau coba ganti Index Kamera (lihat juga [`docs/troubleshooting.md`](troubleshooting.md)).

---

## 5. Panduan Pemilahan 9 Kelas (`WASTE_GUIDANCE`)

Setiap prediksi berstatus **VALID** otomatis menampilkan rekomendasi pemilahan di UI dan kolom laporan:

| Kelas | Kategori | Tujuan Pembuangan | Potensi Daur Ulang |
| --- | --- | --- | --- |
| `organic` | Organik (Mudah Terurai) | 🟢 Tempat Sampah Hijau (Organik) | Sangat Tinggi (Kompos / Biogas) |
| `plastic` | Anorganik (Plastik) | 🟡 Tempat Sampah Kuning (Anorganik) | Tinggi (Bank Sampah / Cacah Plastik) |
| `paper` | Anorganik (Kertas) | 🔵 Tempat Sampah Biru (Kertas) | Tinggi (Pulp Kertas Daur Ulang) |
| `cardboard` | Anorganik (Kardus) | 🔵 Tempat Sampah Biru (Kertas & Kardus) | Sangat Tinggi (Pabrik Kertas / Kerajinan) |
| `metal` | Anorganik (Logam / Kaleng) | 🟡 Tempat Sampah Kuning (Anorganik) | Sangat Tinggi (Peleburan Logam) |
| `glass` | Anorganik (Kaca / Beling) | 🟡 Tempat Sampah Kuning (Kaca) | Tinggi (Peleburan Kaca) |
| `textile` | Anorganik (Tekstil / Kain) | 🟡 Tempat Sampah Kuning / Dropbox Tekstil | Sedang (Donasi / Serat Kain) |
| `battery` | B3 (Bahan Berbahaya & Beracun) | 🔴 Tempat Sampah Merah (B3 / E-Waste) | Khusus (Pengolahan Limbah B3) |
| `trash` | Residu (Sulit Didaur Ulang) | ⚫ Tempat Sampah Abu-abu (Residu) | Rendah (TPA / RDF) |

---

## 6. Tab `📋 Riwayat & Laporan` dan Ekspor CSV

Seluruh deteksi berstatus **VALID** dari tab **Unggah Gambar**, **Kamera Snapshot**, maupun **Kamera Live** disimpan sementara di `st.session_state["detection_history"]` selama sesi browser aktif:

- **Anti-duplikat di mode Live:** pada mode *Kamera Live*, pencatatan hanya dilakukan saat kelas valid **berubah** dari frame sebelumnya (`pred_class != last_logged_class`) agar objek yang diam di depan kamera tidak membanjiri log.
- **Ringkasan statistik:** menampilkan **Total Sampah Terdeteksi (Valid)**, **Jenis Terbanyak**, dan progress bar **Distribusi Jenis Sampah**.
- **Ekspor CSV:** tombol **`📥 Download Laporan Monitoring (CSV)`** mengunduh file `laporan_klasifikasi_sampah_<YYYYMMDD_HHMMSS>.csv` dengan kolom:
  `Waktu`, `Sumber`, `Jenis Sampah`, `Kategori`, `Tempat Sampah`, `Confidence (%)`, `Inferensi (ms)`.
- **Reset sesi:** tombol **`🗑️ Hapus Riwayat`** mengosongkan seluruh log sesi saat ini.
