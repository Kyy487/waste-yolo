"""Streamlit demo application that calls the FastAPI v1 inference service."""

from collections.abc import Mapping
import csv
from datetime import datetime
import io
import os
from pathlib import Path
import time
from typing import Any

import cv2
import numpy as np
import requests
import streamlit as st
import yaml

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_API_CONFIG = REPO_ROOT / "configs" / "api.yaml"

# Panduan penanganan & pemilahan untuk 9 kelas MWCD
WASTE_GUIDANCE: dict[str, dict[str, str]] = {
    "organic": {
        "kategori": "Organik (Mudah Terurai)",
        "tong": "🟢 Tempat Sampah Hijau (Organik)",
        "tindakan": "Pisahkan dari kemasan plastik, tiriskan air berlebih, lalu olah menjadi kompos atau pakan maggot BSF.",
        "daur_ulang": "Sangat Tinggi (Kompos / Biogas)",
    },
    "plastic": {
        "kategori": "Anorganik (Plastik)",
        "tong": "🟡 Tempat Sampah Kuning (Anorganik)",
        "tindakan": "Kosongkan isi, bilas sisa makanan/minuman, lepaskan label jika memungkinkan, lalu pipihkan botol agar hemat ruang.",
        "daur_ulang": "Tinggi (Bank Sampah / Cacah Plastik)",
    },
    "paper": {
        "kategori": "Anorganik (Kertas)",
        "tong": "🔵 Tempat Sampah Biru (Kertas)",
        "tindakan": "Pastikan kertas dalam kondisi kering dan tidak terkena minyak atau sisa makanan sebelum dikumpulkan.",
        "daur_ulang": "Tinggi (Pulp Kertas Daur Ulang)",
    },
    "cardboard": {
        "kategori": "Anorganik (Kardus)",
        "tong": "🔵 Tempat Sampah Biru (Kertas & Kardus)",
        "tindakan": "Lipat kardus hingga pipih, lepas selotip plastik, dan simpan di tempat kering.",
        "daur_ulang": "Sangat Tinggi (Pabrik Kertas / Kerajinan)",
    },
    "metal": {
        "kategori": "Anorganik (Logam / Kaleng)",
        "tong": "🟡 Tempat Sampah Kuning (Anorganik)",
        "tindakan": "Kosongkan dan bilas kaleng minuman/makanan, tekan hingga pipih untuk memudahkan pengangkutan.",
        "daur_ulang": "Sangat Tinggi (Peleburan Logam)",
    },
    "glass": {
        "kategori": "Anorganik (Kaca / Beling)",
        "tong": "🟡 Tempat Sampah Kuning (Kaca)",
        "tindakan": "Bilas botol kaca hingga bersih. Jika pecah, bungkus rapat dengan kertas tebal dan beri label peringatan agar aman bagi petugas.",
        "daur_ulang": "Tinggi (Peleburan Kaca)",
    },
    "textile": {
        "kategori": "Anorganik (Tekstil / Kain)",
        "tong": "🟡 Tempat Sampah Kuning / Dropbox Tekstil",
        "tindakan": "Jika masih layak pakai, cuci dan sumbangkan. Jika rusak, pisahkan dari sampah basah untuk didaur ulang menjadi kain perca/majun.",
        "daur_ulang": "Sedang (Donasi / Serat Kain)",
    },
    "battery": {
        "kategori": "B3 (Bahan Berbahaya & Beracun)",
        "tong": "🔴 Tempat Sampah Merah (B3 / E-Waste)",
        "tindakan": "JANGAN dibuang ke tempat sampah biasa atau dibakar. Tutup kutub baterai dengan selotip dan serahkan ke dropbox limbah B3.",
        "daur_ulang": "Khusus (Pengolahan Limbah B3)",
    },
    "e-waste": {
        "kategori": "B3 (Limbah Elektronik)",
        "tong": "🔴 Tempat Sampah Merah (B3 / E-Waste)",
        "tindakan": "Jangan dibongkar sembarangan. Kumpulkan ke fasilitas pengumpulan e-waste resmi untuk ekstraksi komponen aman.",
        "daur_ulang": "Khusus (Fasilitas E-Waste)",
    },
    "trash": {
        "kategori": "Residu (Sulit Didaur Ulang)",
        "tong": "⚫ Tempat Sampah Abu-abu (Residu)",
        "tindakan": "Pastikan tidak ada komponen organik atau B3 yang tercampur sebelum dibuang ke tempat pembuangan akhir (TPA).",
        "daur_ulang": "Rendah (TPA / RDF)",
    },
}


class APIClientError(RuntimeError):
    """Raised when the inference API returns an error or cannot be reached."""

    def __init__(self, message: str, code: str | None = None) -> None:
        super().__init__(message)
        self.code = code


def load_api_config(config_path: Path | None = None) -> dict[str, Any]:
    """Load API configuration from ``configs/api.yaml``."""
    target = config_path or DEFAULT_API_CONFIG
    with target.open("r", encoding="utf-8") as handle:
        data = yaml.safe_load(handle)
    if not isinstance(data, dict):
        raise ValueError(f"Expected a YAML mapping in {target}")
    return data


def default_api_base_url(api_config: Mapping[str, Any]) -> str:
    """Resolve default API base URL from environment or ``configs/api.yaml``."""
    env_url = os.environ.get("WASTE_API_BASE_URL", "").strip()
    if env_url:
        return env_url.rstrip("/")
    api_section = api_config["api"]
    host = str(api_section["host"])
    port = int(api_section["port"])
    return f"http://{host}:{port}"


def build_endpoint_url(base_url: str, prefix: str, path: str) -> str:
    """Join base URL, API version prefix, and endpoint path cleanly."""
    clean_base = base_url.rstrip("/")
    clean_prefix = "/" + prefix.strip("/")
    clean_path = "/" + path.lstrip("/")
    return f"{clean_base}{clean_prefix}{clean_path}"


def parse_api_error(response: requests.Response) -> tuple[str | None, str]:
    """Extract uniform error code and message from a non-200 API response."""
    try:
        payload = response.json()
    except ValueError:
        return None, f"API mengembalikan status HTTP {response.status_code}."

    if isinstance(payload, dict) and isinstance(payload.get("error"), dict):
        err = payload["error"]
        code = str(err.get("code", "API_ERROR"))
        message = str(err.get("message", f"HTTP {response.status_code}"))
        return code, message
    return None, f"API mengembalikan status HTTP {response.status_code}."


def fetch_health(
    base_url: str,
    prefix: str,
    timeout: float = 5.0,
) -> dict[str, Any]:
    """Call ``GET /v1/health`` and return the parsed JSON payload."""
    url = build_endpoint_url(base_url, prefix, "/health")
    try:
        response = requests.get(url, timeout=timeout)
    except requests.RequestException as exc:
        raise APIClientError(f"Tidak dapat terhubung ke API di {base_url}.") from exc

    if response.status_code != 200:
        code, message = parse_api_error(response)
        raise APIClientError(message, code=code)
    return dict(response.json())


def fetch_model_info(
    base_url: str,
    prefix: str,
    timeout: float = 5.0,
) -> dict[str, Any]:
    """Call ``GET /v1/model`` and return active model metadata."""
    url = build_endpoint_url(base_url, prefix, "/model")
    try:
        response = requests.get(url, timeout=timeout)
    except requests.RequestException as exc:
        raise APIClientError(f"Gagal mengambil info model dari {base_url}.") from exc

    if response.status_code != 200:
        code, message = parse_api_error(response)
        raise APIClientError(message, code=code)
    return dict(response.json())


def predict_image(
    base_url: str,
    prefix: str,
    filename: str,
    image_bytes: bytes,
    content_type: str,
    top_k: int,
    timeout: float = 15.0,
) -> dict[str, Any]:
    """Upload one image to ``POST /v1/predict`` and return the prediction."""
    url = build_endpoint_url(base_url, prefix, "/predict")
    try:
        response = requests.post(
            url,
            params={"top_k": top_k},
            files={"file": (filename, image_bytes, content_type)},
            timeout=timeout,
        )
    except requests.RequestException as exc:
        raise APIClientError(
            f"Gagal mengirim gambar ke API di {base_url}. Pastikan server FastAPI aktif."
        ) from exc

    if response.status_code != 200:
        code, message = parse_api_error(response)
        raise APIClientError(message, code=code)
    return dict(response.json())


def detect_object_bbox(frame: np.ndarray) -> tuple[int, int, int, int]:
    """Detect primary foreground object bounding box in frame using edge/contour analysis."""
    h, w = frame.shape[:2]
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (7, 7), 0)

    # Deteksi tepi objek menggunakan Canny + morfologi dilasi agar kontur menyatu
    edges = cv2.Canny(blurred, 40, 130)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (15, 15))
    closed = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, kernel)

    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    # Cari kontur terbesar yang berada di sekitar area tengah layar
    best_box: tuple[int, int, int, int] | None = None
    best_score = 0.0
    frame_area = float(h * w)
    center_x, center_y = w / 2.0, h / 2.0

    for cnt in contours:
        x, y, bw, bh = cv2.boundingRect(cnt)
        area = float(bw * bh)
        # Abaikan noise terlalu kecil (< 3%) atau hampir memenuhi seluruh layar (> 85%)
        if area < frame_area * 0.03 or area > frame_area * 0.85:
            continue

        obj_cx = x + bw / 2.0
        obj_cy = y + bh / 2.0
        dist = ((obj_cx - center_x) ** 2 + (obj_cy - center_y) ** 2) ** 0.5
        max_dist = (center_x**2 + center_y**2) ** 0.5
        center_weight = max(0.1, 1.0 - (dist / max_dist))

        score = area * center_weight
        if score > best_score:
            best_score = score
            pad = 15
            x1 = max(0, x - pad)
            y1 = max(0, y - pad)
            x2 = min(w, x + bw + pad)
            y2 = min(h, y + bh + pad)
            best_box = (x1, y1, x2, y2)

    if best_box is not None:
        return best_box

    # Fallback: kotak fokus tengah default jika latar sangat ramai/tidak kontras
    box_w = int(w * 0.55)
    box_h = int(h * 0.65)
    x1 = (w - box_w) // 2
    y1 = (h - box_h) // 2
    return (x1, y1, x1 + box_w, y1 + box_h)


def draw_yolo_style_box(
    frame: np.ndarray,
    bbox: tuple[int, int, int, int],
    label: str,
    color: tuple[int, int, int],
) -> np.ndarray:
    """Draw a YOLO-style bounding box with a filled label tag above the box."""
    x1, y1, x2, y2 = bbox
    annotated = frame.copy()

    # Garis kotak utama
    cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 3)

    # Sudut tebal (corner accents) agar terlihat modern
    corner_len = min(25, (x2 - x1) // 4, (y2 - y1) // 4)
    cv2.line(annotated, (x1, y1), (x1 + corner_len, y1), color, 6)
    cv2.line(annotated, (x1, y1), (x1, y1 + corner_len), color, 6)
    cv2.line(annotated, (x2, y1), (x2 - corner_len, y1), color, 6)
    cv2.line(annotated, (x2, y1), (x2, y1 + corner_len), color, 6)
    cv2.line(annotated, (x1, y2), (x1 + corner_len, y2), color, 6)
    cv2.line(annotated, (x1, y2), (x1, y2 - corner_len), color, 6)
    cv2.line(annotated, (x2, y2), (x2 - corner_len, y2), color, 6)
    cv2.line(annotated, (x2, y2), (x2, y2 - corner_len), color, 6)

    # Label background di atas kotak
    font = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = 0.65
    thickness = 2
    (text_w, text_h), baseline = cv2.getTextSize(label, font, font_scale, thickness)

    tag_y1 = max(0, y1 - text_h - 14)
    tag_y2 = max(text_h + 14, y1)
    tag_x2 = min(annotated.shape[1], x1 + text_w + 14)

    cv2.rectangle(annotated, (x1, tag_y1), (tag_x2, tag_y2), color, -1)
    cv2.putText(
        annotated,
        label,
        (x1 + 7, tag_y2 - 7),
        font,
        font_scale,
        (255, 255, 255),
        thickness,
        cv2.LINE_AA,
    )
    return annotated


def format_metric_value(value: float | None) -> str:
    """Format an optional metric value without fabricating numbers."""
    if value is None:
        return "Belum dievaluasi (null)"
    return f"{value:.4f}"


def get_waste_guidance(pred_class: str) -> dict[str, str]:
    """Return sorting and handling recommendation for a predicted waste class."""
    key = pred_class.strip().lower()
    return WASTE_GUIDANCE.get(
        key,
        {
            "kategori": f"Kategori {pred_class}",
            "tong": "⚪ Sesuaikan dengan jenis material sampah",
            "tindakan": "Pisahkan sampah berdasarkan bahan penyusunnya sebelum dibuang.",
            "daur_ulang": "Perlu pengecekan manual",
        },
    )


def init_history_state() -> None:
    """Initialize session state for storing valid detection logs."""
    if "detection_history" not in st.session_state:
        st.session_state["detection_history"] = []


def record_valid_detection(
    source: str,
    pred_class: str,
    confidence: float,
    inference_ms: float,
) -> None:
    """Append a valid detection record into session history."""
    init_history_state()
    guidance = get_waste_guidance(pred_class)
    st.session_state["detection_history"].append(
        {
            "Waktu": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "Sumber": source,
            "Jenis Sampah": pred_class,
            "Kategori": guidance["kategori"],
            "Tempat Sampah": guidance["tong"],
            "Confidence (%)": round(confidence * 100, 2),
            "Inferensi (ms)": round(inference_ms, 1),
        }
    )


def render_prediction_result(
    result: dict[str, Any],
    threshold: float,
    source: str,
    show_top_k: bool = True,
    log_history: bool = True,
) -> None:
    """Render prediction metrics, validation badge, waste guidance, and Top-K."""
    pred_class = str(result["predicted_class"])
    confidence = float(result["confidence"])
    inference_ms = float(result["inference_ms"])
    valid = confidence > threshold
    threshold_pct = threshold * 100

    if valid:
        st.success(
            f"✅ **STATUS: VALID** — Prediksi **{pred_class}** diyakini akurat "
            f"({confidence * 100:.2f}% > {threshold_pct:.0f}%)."
        )
        if log_history:
            record_valid_detection(source, pred_class, confidence, inference_ms)
    else:
        st.error(
            f"❌ **STATUS: TIDAK VALID** — Tingkat keyakinan terlalu rendah "
            f"({confidence * 100:.2f}% ≤ {threshold_pct:.0f}%). Objek tidak dikenali dengan pasti."
        )

    col1, col2, col3, col4 = st.columns(4)
    col1.metric("Prediksi", pred_class if valid else f"{pred_class} (?)")
    col2.metric("Confidence", f"{confidence * 100:.2f}%")
    col3.metric("Status", "VALID" if valid else "TIDAK VALID")
    col4.metric("Inferensi", f"{inference_ms:.1f} ms")

    if valid:
        guidance = get_waste_guidance(pred_class)
        with st.container(border=True):
            st.markdown(f"### ♻️ Panduan Pemilahan & Penanganan (`{pred_class}`)")
            st.markdown(
                f"- **Kategori:** {guidance['kategori']}\n"
                f"- **Tujuan Pembuangan:** {guidance['tong']}\n"
                f"- **Potensi Daur Ulang:** {guidance['daur_ulang']}\n"
                f"- **Saran Tindakan:** {guidance['tindakan']}"
            )

    if show_top_k and "top_k" in result:
        st.subheader(f"Top-{len(result['top_k'])} Confidence")
        for item in result["top_k"]:
            label = str(item["class"])
            score = float(item["confidence"])
            st.write(f"**{label}** — {score * 100:.2f}%")
            st.progress(min(max(score, 0.0), 1.0))

    st.caption(f"Model version: `{result.get('model_version', '-')}`")


def render_app() -> None:
    """Render the Streamlit demo interface."""
    init_history_state()
    api_config = load_api_config()
    prefix = str(api_config["api"]["prefix"])
    inference_cfg = api_config["inference"]
    top_k_min = int(inference_cfg["top_k_min"])
    top_k_max = int(inference_cfg["top_k_max"])
    top_k_default = int(inference_cfg["top_k_default"])
    max_upload_mb = int(inference_cfg["max_upload_mb"])
    allowed_types = [
        str(ext).lstrip(".").lower() for ext in inference_cfg["allowed_extensions"]
    ]

    st.set_page_config(
        page_title="Klasifikasi Sampah (YOLO-cls)",
        page_icon="♻️",
        layout="centered",
    )

    st.title("Klasifikasi Jenis Sampah (YOLO-cls)")
    st.caption(
        "Sistem klasifikasi & panduan pemilahan 9 kelas sampah (MWCD) berbasis "
        f"FastAPI `{prefix}` dengan kotak deteksi objek & validasi confidence."
    )

    with st.sidebar:
        st.header("Pengaturan & Status API")
        base_url = st.text_input(
            "API Base URL",
            value=default_api_base_url(api_config),
            help="Alamat server FastAPI (default dari configs/api.yaml).",
        )
        threshold_pct = st.slider(
            "Ambang Batas Validasi (%)",
            min_value=50,
            max_value=95,
            value=70,
            step=5,
            help="Prediksi dengan confidence di atas batas ini dinyatakan VALID.",
        )
        threshold = threshold_pct / 100.0

        top_k = st.slider(
            "Jumlah Top-K",
            min_value=top_k_min,
            max_value=top_k_max,
            value=top_k_default,
        )

        st.subheader("Status Layanan")
        api_ready = False
        try:
            health = fetch_health(base_url, prefix)
            model_loaded = bool(health.get("model_loaded", False))
            api_version = str(health.get("api_version", "-"))
            if model_loaded:
                st.success(f"API aktif ({api_version}) · Model siap")
                api_ready = True
            else:
                st.warning(f"API aktif ({api_version}) · Model belum dimuat")
        except APIClientError as exc:
            st.error(str(exc))

        st.subheader("Metadata Model")
        try:
            info = fetch_model_info(base_url, prefix)
            metrics = info.get("metrics") or {}
            st.markdown(
                "\n".join(
                    [
                        f"- **Nama:** `{info.get('name', '-')}`",
                        f"- **Versi:** `{info.get('version', '-')}`",
                        f"- **Arsitektur:** `{info.get('architecture', '-')}`",
                        f"- **Input:** `{info.get('input_size', '-')}` px (`{info.get('format', '-')}`)",
                        f"- **Dataset:** {info.get('trained_on', '-')}",
                        f"- **Test Accuracy:** {format_metric_value(metrics.get('test_accuracy'))}",
                        f"- **Test Macro-F1:** {format_metric_value(metrics.get('test_macro_f1'))}",
                    ]
                )
            )
        except APIClientError:
            st.info("Metadata model belum tersedia karena API belum terhubung.")

    if not api_ready:
        st.info(
            "Jalankan server API terlebih dahulu dengan "
            "`uvicorn src.api.main:app --reload --port 8000` sebelum melakukan deteksi."
        )

    tab_upload, tab_realtime, tab_history = st.tabs(
        ["📁 Unggah Gambar", "📷 Kamera Real-time", "📋 Riwayat & Laporan"]
    )

    # --- TAB 1: UNGGAH GAMBAR ---
    with tab_upload:
        uploaded = st.file_uploader(
            f"Unggah gambar sampah ({', '.join(ext.upper() for ext in allowed_types)}, maks. {max_upload_mb} MB)",
            type=allowed_types,
        )

        if uploaded is not None:
            image_bytes = uploaded.getvalue()
            img_placeholder = st.empty()
            img_placeholder.image(image_bytes, caption=uploaded.name, use_column_width=True)

            size_mb = len(image_bytes) / (1024 * 1024)
            if size_mb > max_upload_mb:
                st.warning(
                    f"Ukuran file {size_mb:.2f} MB melebihi batas {max_upload_mb} MB."
                )

            if st.button("Prediksi Jenis Sampah", type="primary", use_container_width=True):
                with st.spinner("Mendeteksi objek & mengirim gambar ke API..."):
                    try:
                        result = predict_image(
                            base_url=base_url,
                            prefix=prefix,
                            filename=uploaded.name,
                            image_bytes=image_bytes,
                            content_type=uploaded.type or "application/octet-stream",
                            top_k=top_k,
                        )
                    except APIClientError as exc:
                        prefix_code = f"[{exc.code}] " if exc.code else ""
                        st.error(f"{prefix_code}{exc}")
                    else:
                        # Gambar kotak deteksi di sekitar objek pada gambar unggahan
                        np_arr = np.frombuffer(image_bytes, np.uint8)
                        cv_img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
                        if cv_img is not None:
                            pred_class = str(result["predicted_class"])
                            confidence = float(result["confidence"])
                            valid = confidence > threshold
                            box_color = (0, 180, 0) if valid else (0, 0, 220)
                            status_tag = "VALID" if valid else "TIDAK VALID"
                            bbox = detect_object_bbox(cv_img)
                            boxed_img = draw_yolo_style_box(
                                cv_img,
                                bbox,
                                f"{pred_class.upper()} {confidence * 100:.1f}% ({status_tag})",
                                box_color,
                            )
                            img_placeholder.image(
                                cv2.cvtColor(boxed_img, cv2.COLOR_BGR2RGB),
                                caption=f"Hasil Deteksi: {uploaded.name}",
                                use_column_width=True,
                            )

                        render_prediction_result(
                            result=result,
                            threshold=threshold,
                            source=f"Upload ({uploaded.name})",
                            show_top_k=True,
                            log_history=True,
                        )

    # --- TAB 2: KAMERA REAL-TIME ---
    with tab_realtime:
        cam_mode = st.radio(
            "Pilih Mode Kamera:",
            options=["Live Streaming Otomatis (Webcam)", "Ambil Foto Sekali (Snapshot)"],
            horizontal=True,
        )

        if cam_mode == "Ambil Foto Sekali (Snapshot)":
            cam_photo = st.camera_input("Arahkan sampah ke kamera lalu klik Take Photo")
            if cam_photo is not None:
                photo_bytes = cam_photo.getvalue()
                with st.spinner("Menganalisis foto kamera..."):
                    try:
                        result = predict_image(
                            base_url=base_url,
                            prefix=prefix,
                            filename="camera_capture.jpg",
                            image_bytes=photo_bytes,
                            content_type="image/jpeg",
                            top_k=top_k,
                        )
                    except APIClientError as exc:
                        prefix_code = f"[{exc.code}] " if exc.code else ""
                        st.error(f"{prefix_code}{exc}")
                    else:
                        np_arr = np.frombuffer(photo_bytes, np.uint8)
                        cv_img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
                        if cv_img is not None:
                            pred_class = str(result["predicted_class"])
                            confidence = float(result["confidence"])
                            valid = confidence > threshold
                            box_color = (0, 180, 0) if valid else (0, 0, 220)
                            status_tag = "VALID" if valid else "TIDAK VALID"
                            bbox = detect_object_bbox(cv_img)
                            boxed_img = draw_yolo_style_box(
                                cv_img,
                                bbox,
                                f"{pred_class.upper()} {confidence * 100:.1f}% ({status_tag})",
                                box_color,
                            )
                            st.image(
                                cv2.cvtColor(boxed_img, cv2.COLOR_BGR2RGB),
                                caption="Hasil Deteksi Kamera",
                                use_column_width=True,
                            )

                        render_prediction_result(
                            result=result,
                            threshold=threshold,
                            source="Kamera Snapshot",
                            show_top_k=True,
                            log_history=True,
                        )

        else:
            col_ctrl1, col_ctrl2, col_ctrl3 = st.columns([1, 1, 1])
            with col_ctrl1:
                run_live = st.toggle("▶️ Aktifkan Kamera Live", value=False)
            with col_ctrl2:
                crop_to_box = st.toggle(
                    "🎯 Fokus Kotak Objek",
                    value=True,
                    help="Memotong gambar mengikuti kotak objek otomatis agar latar belakang tidak mengganggu akurasi.",
                )
            with col_ctrl3:
                cam_index = st.number_input(
                    "Index Kamera",
                    min_value=0,
                    max_value=5,
                    value=0,
                    step=1,
                )

            frame_placeholder = st.empty()
            status_placeholder = st.empty()
            metrics_placeholder = st.empty()
            guidance_placeholder = st.empty()

            if run_live:
                cap = cv2.VideoCapture(int(cam_index))
                if not cap.isOpened():
                    st.error(
                        "Tidak dapat membuka webcam. Pastikan kamera tidak sedang "
                        "dipakai aplikasi lain atau coba ganti Index Kamera."
                    )
                else:
                    last_logged_class: str | None = None
                    try:
                        while run_live:
                            ret, frame = cap.read()
                            if not ret:
                                st.warning("Gagal membaca frame dari kamera.")
                                break

                            # Deteksi koordinat kotak objek secara otomatis
                            x1, y1, x2, y2 = detect_object_bbox(frame)
                            target_img = frame[y1:y2, x1:x2] if crop_to_box else frame

                            ok, buffer = cv2.imencode(".jpg", target_img)
                            if not ok:
                                continue

                            try:
                                result = predict_image(
                                    base_url=base_url,
                                    prefix=prefix,
                                    filename="live_frame.jpg",
                                    image_bytes=buffer.tobytes(),
                                    content_type="image/jpeg",
                                    top_k=top_k,
                                    timeout=5.0,
                                )
                                pred_class = str(result["predicted_class"])
                                confidence = float(result["confidence"])
                                inference_ms = float(result["inference_ms"])
                                valid = confidence > threshold

                                status_text = "VALID" if valid else "TIDAK VALID"
                                box_color = (0, 180, 0) if valid else (0, 0, 220)
                                box_label = (
                                    f"{pred_class.upper()} {confidence * 100:.1f}% [{status_text}]"
                                )

                                # Gambar kotak deteksi bergaya YOLO mengikuti objek
                                annotated_frame = draw_yolo_style_box(
                                    frame,
                                    (x1, y1, x2, y2),
                                    box_label,
                                    box_color,
                                )

                                rgb_frame = cv2.cvtColor(annotated_frame, cv2.COLOR_BGR2RGB)
                                frame_placeholder.image(
                                    rgb_frame,
                                    channels="RGB",
                                    use_column_width=True,
                                )

                                with status_placeholder.container():
                                    if valid:
                                        st.success(
                                            f"✅ **STATUS: VALID** — **{pred_class}** "
                                            f"({confidence * 100:.2f}% > {threshold_pct}%)"
                                        )
                                        if pred_class != last_logged_class:
                                            record_valid_detection(
                                                "Kamera Live",
                                                pred_class,
                                                confidence,
                                                inference_ms,
                                            )
                                            last_logged_class = pred_class
                                    else:
                                        st.error(
                                            f"❌ **STATUS: TIDAK VALID** — **{pred_class}** "
                                            f"({confidence * 100:.2f}% ≤ {threshold_pct}%)"
                                        )
                                        last_logged_class = None

                                with metrics_placeholder.container():
                                    m1, m2, m3, m4 = st.columns(4)
                                    m1.metric("Prediksi", pred_class)
                                    m2.metric("Confidence", f"{confidence * 100:.2f}%")
                                    m3.metric("Status", status_text)
                                    m4.metric("Inferensi", f"{inference_ms:.1f} ms")

                                with guidance_placeholder.container():
                                    if valid:
                                        guidance = get_waste_guidance(pred_class)
                                        st.info(
                                            f"**{guidance['tong']}** — {guidance['tindakan']}"
                                        )

                            except APIClientError as exc:
                                status_placeholder.error(str(exc))
                                break

                            time.sleep(0.15)
                    finally:
                        cap.release()
            else:
                st.info(
                    "Geser tombol **▶️ Aktifkan Kamera Live** di atas untuk mulai "
                    "mendeteksi objek dengan kotak pelacak otomatis."
                )

    # --- TAB 3: RIWAYAT & LAPORAN ---
    with tab_history:
        st.subheader("Rekapitulasi Deteksi Sampah (Status VALID)")
        history: list[dict[str, Any]] = st.session_state["detection_history"]

        if not history:
            st.info(
                "Belum ada data deteksi yang berstatus VALID pada sesi ini. "
                "Lakukan prediksi di tab Unggah Gambar atau Kamera Real-time."
            )
        else:
            counts: dict[str, int] = {}
            for row in history:
                jenis = str(row["Jenis Sampah"])
                counts[jenis] = counts.get(jenis, 0) + 1

            total_valid = len(history)
            top_waste = max(counts.items(), key=lambda item: item[1])[0]

            col_stat1, col_stat2 = st.columns(2)
            col_stat1.metric("Total Sampah Terdeteksi (Valid)", total_valid)
            col_stat2.metric("Jenis Terbanyak", top_waste)

            st.markdown("#### Distribusi Jenis Sampah")
            for jenis, jumlah in sorted(
                counts.items(), key=lambda item: item[1], reverse=True
            ):
                persen = (jumlah / total_valid) * 100
                st.write(f"**{jenis}** — {jumlah} item ({persen:.1f}%)")
                st.progress(min(max(jumlah / total_valid, 0.0), 1.0))

            st.markdown("#### Log Deteksi")
            for idx, item in enumerate(reversed(history), start=1):
                with st.container(border=True):
                    st.markdown(
                        f"**#{len(history) - idx + 1} · {item['Jenis Sampah']}** "
                        f"(`{item['Confidence (%)']}%`) — *{item['Waktu']}* ({item['Sumber']})\n\n"
                        f"{item['Tempat Sampah']} | {item['Kategori']}"
                    )

            csv_buffer = io.StringIO()
            fieldnames = list(history[0].keys())
            writer = csv.DictWriter(csv_buffer, fieldnames=fieldnames)
            writer.writeheader()
            writer.writerows(history)

            col_btn1, col_btn2 = st.columns([2, 1])
            with col_btn1:
                st.download_button(
                    label="📥 Download Laporan Monitoring (CSV)",
                    data=csv_buffer.getvalue(),
                    file_name=f"laporan_klasifikasi_sampah_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv",
                    mime="text/csv",
                    type="primary",
                    use_container_width=True,
                )
            with col_btn2:
                if st.button("🗑️ Hapus Riwayat", use_container_width=True):
                    st.session_state["detection_history"] = []
                    st.rerun()

    st.divider()
    st.caption(
        "Dataset: Israt Jahan, Sanjida Tasneem, Fahmida Rifha. "
        "Merged Waste Classification Dataset (MWCD), Mendeley Data V1, "
        "DOI: 10.17632/x863v66fv3.1 (CC BY 4.0)."
    )


if __name__ == "__main__":
    render_app()