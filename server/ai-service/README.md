# Birdora AI service

Python 3.11+ CPU inference service. Model files are deliberately not committed.

Place these files in `ai-service/models/`:

- `ssd_mobilenet.onnx`
- `bird_model.onnx`
- `bird_info.json`

Verify them against `models.sha256` before deployment.

Install and run:

```sh
python -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app:app --host 127.0.0.1 --port 8100
```

`GET /health` must return `ready: true` before enabling `AI_RECOGNITION_ENABLED`.
