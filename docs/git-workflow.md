# Panduan Kolaborasi Git

Panduan singkat alur kerja Git tim agar branch `main` selalu stabil, rapi, dan bebas dari file besar (dataset/bobot model).

---

## 1. Aturan Branch

- **`main`** selalu dalam keadaan bisa dijalankan dan lolos lint + test. **Jangan push langsung ke `main`** dan **jangan melakukan `git push --force`**.
- Kerjakan perubahan di branch fitur masing-masing dengan prefiks jelas:
  - `feat/<nama-atau-fitur>` (contoh: `feat/Handhikaap`, `feat/api-v1`, `feat/eval-onnx`)
  - `fix/<masalah>` (contoh: `fix/streamlit-compat`)
  - `docs/<topik>` (contoh: `docs/setup-guide`)

```powershell
# Pastikan main terbaru sebelum membuat branch baru
git checkout main
git pull origin main
git checkout -b feat/nama-fitur
```

---

## 2. File yang TIDAK Boleh Di-commit

File berikut sudah diatur di [`.gitignore`](../.gitignore) dan **tidak boleh di-commit** ke Git:

| Pola / Folder | Alasan | Cara Berbagi ke Tim |
| --- | --- | --- |
| `data/*` (kecuali `.gitkeep`) | Dataset MWCD 35.168 gambar terlalu besar (~ratusan MB–GB) | Unduh Mendeley Data hanya jika mau training ulang |
| `models/*`, `*.pt`, `*.onnx` | Bobot model biner berukuran besar | Bagikan `models/model.onnx` via WhatsApp / Google Drive |
| `runs/`, `*.log`, `wandb/` | Log & artefak training lokal sementara | Simpan ringkasan metrik di `results/` |
| `.venv/`, `__pycache__/`, `.pytest_cache/` | Lingkungan & cache Python lokal | Buat ulang lewat `requirements.txt` |
| `.env` | Secret / konfigurasi sensitif lokal | Gunakan variabel lingkungan |

> Sebelum `git add`, selalu cek `git status` agar tidak ada file `.pt`, `.onnx`, atau folder `data/` yang ikut masuk staging.

---

## 3. Alur Harian (Pull → Edit → Verify → Commit → Push)

1. **Sinkronisasi terbaru dari remote:**
   ```powershell
   git pull origin <nama-branch>
   ```
2. **Kerjakan perubahan kecil dan terfokus.**
3. **Wajib verifikasi sebelum commit:**
   ```powershell
   ruff check .
   black --check .
   python -m pytest -q
   ```
4. **Cek perubahan & buat commit** dengan format *Conventional Commits*:
   - `feat(eval): tambah evaluasi per kelas dan ekspor onnx`
   - `feat(api): implementasi endpoint FastAPI v1`
   - `fix(app): perbaiki kompatibilitas st.image di streamlit 1.39`
   - `docs: tambah panduan setup dan arsitektur di docs/`

   ```powershell
   git status -sb
   git add <file-yang-diubah>
   git commit -m "docs: tambah dokumentasi proyek di docs/"
   ```
5. **Push ke branch Anda dan buka Pull Request (PR) ke `main`:**
   ```powershell
   git push -u origin <nama-branch>
   ```

---

## 4. Checklist Pull Request (PR)

Setiap PR minimal direview 1 anggota tim sebelum di-merge ke `main`. Pastikan deskripsi PR memuat:

- [ ] **Apa yang berubah** dan **alasannya**
- [ ] **Cara menguji** (perintah yang dijalankan & hasil sebenarnya)
- [ ] **Dampak ke kontrak** (API `/v1`, urutan kelas, atau artefak — jika ada)
- [ ] `ruff check .`, `black --check .`, dan `python -m pytest -q` lolos
- [ ] Tidak ada dataset, file `.pt`/`.onnx`, atau secret yang ikut ter-commit
