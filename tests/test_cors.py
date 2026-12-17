"""Tests for CORS configuration on the FastAPI app."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from src.api.main import create_app


def _write_minimal_configs(root: Path) -> tuple[Path, Path]:
    api_cfg = root / "api.yaml"
    data_cfg = root / "data.yaml"
    api_cfg.write_text(
        """
api:
  version: v1
  prefix: /v1
model:
  path: models/model.onnx
  card: models/model_card.json
  format: onnx
  input_size: 224
inference:
  top_k_default: 3
  top_k_min: 1
  top_k_max: 9
  batch_limit: 16
  max_upload_mb: 5
  allowed_extensions: [".jpg", ".jpeg", ".png"]
logging:
  requests: false
  store_images: false
cors:
  enabled: true
  allow_origins: ["http://localhost:5173", "http://127.0.0.1:5173"]
  allow_methods: ["GET", "POST", "OPTIONS"]
  allow_headers: ["*"]
""".strip(),
        encoding="utf-8",
    )
    data_cfg.write_text(
        """
classes: [battery, cardboard, glass, metal, organic, paper, plastic, textile, trash]
dataset:
  name: "MWCD v1"
preprocess:
  image_size: 224
""".strip(),
        encoding="utf-8",
    )
    return api_cfg, data_cfg


def test_cors_preflight_allows_local_frontend_origin(tmp_path: Path) -> None:
    api_cfg, data_cfg = _write_minimal_configs(tmp_path)
    app = create_app(root=tmp_path, api_config_path=api_cfg, data_config_path=data_cfg)

    with TestClient(app) as client:
        response = client.options(
            "/v1/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert response.status_code == 200
    assert (
        response.headers.get("access-control-allow-origin") == "http://localhost:5173"
    )


def test_cors_blocks_unknown_origin(tmp_path: Path) -> None:
    api_cfg, data_cfg = _write_minimal_configs(tmp_path)
    app = create_app(root=tmp_path, api_config_path=api_cfg, data_config_path=data_cfg)

    with TestClient(app) as client:
        response = client.options(
            "/v1/health",
            headers={
                "Origin": "http://evil.example",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert response.status_code == 400
    assert "access-control-allow-origin" not in response.headers
