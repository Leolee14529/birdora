import io
import json
import os
import threading
from pathlib import Path

import numpy as np
import onnxruntime as ort
from fastapi import FastAPI, File, Form, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = 25_000_000

ROOT = Path(__file__).resolve().parent
MODEL_DIR = Path(os.getenv("AI_MODEL_DIR", ROOT / "models"))
DETECT_PATH = MODEL_DIR / "ssd_mobilenet.onnx"
CLASSIFY_PATH = MODEL_DIR / "bird_model.onnx"
LABEL_PATH = MODEL_DIR / "bird_info.json"
DETECTION_MIN_SCORE = float(os.getenv("AI_DETECTION_MIN_SCORE", "0.30"))
CLASSIFICATION_MIN_CONFIDENCE = float(os.getenv("AI_CLASSIFICATION_MIN_CONFIDENCE", "0.01"))
MODEL_VERSION = os.getenv("AI_MODEL_VERSION", "osea-20240824-v1")

app = FastAPI(title="Birdora AI", docs_url=None, redoc_url=None)
lock = threading.Semaphore(1)
detect_session = None
classify_session = None
labels = []


def error(code: str, message: str, status: int = 422):
    return JSONResponse(status_code=status, content={"code": code, "message": message})


@app.on_event("startup")
def load_models():
    global detect_session, classify_session, labels
    if not (DETECT_PATH.exists() and CLASSIFY_PATH.exists() and LABEL_PATH.exists()):
        return
    options = ort.SessionOptions()
    options.intra_op_num_threads = max(1, int(os.getenv("AI_ONNX_THREADS", "2")))
    detect_session = ort.InferenceSession(str(DETECT_PATH), sess_options=options, providers=["CPUExecutionProvider"])
    classify_session = ort.InferenceSession(str(CLASSIFY_PATH), sess_options=options, providers=["CPUExecutionProvider"])
    labels = json.loads(LABEL_PATH.read_text(encoding="utf-8"))


@app.get("/health")
def health():
    ready = detect_session is not None and classify_session is not None and bool(labels)
    return {"ready": ready, "modelVersion": MODEL_VERSION, "classes": len(labels)}


def decode_image(data: bytes) -> Image.Image:
    image = Image.open(io.BytesIO(data))
    image = ImageOps.exif_transpose(image).convert("RGB")
    if image.width < 16 or image.height < 16:
        raise ValueError("image too small")
    return image


def detect_bird(image: Image.Image) -> Image.Image | None:
    array = np.asarray(image, dtype=np.uint8)[None, ...]
    outputs = detect_session.run(None, {detect_session.get_inputs()[0].name: array})
    boxes, classes, scores, count = outputs
    candidates = []
    for index in range(int(float(np.ravel(count)[0]))):
        cls = int(classes[0][index])
        score = float(scores[0][index])
        if cls == 16 and score >= DETECTION_MIN_SCORE:
            candidates.append((score, boxes[0][index]))
    if not candidates:
        return None
    _, box = max(candidates, key=lambda item: item[0])
    top, left, bottom, right = [float(x) for x in box]
    x1 = max(0, min(image.width - 1, int(left * image.width)))
    y1 = max(0, min(image.height - 1, int(top * image.height)))
    x2 = max(x1 + 1, min(image.width, int(right * image.width)))
    y2 = max(y1 + 1, min(image.height, int(bottom * image.height)))
    return image.crop((x1, y1, x2, y2))


def classify(image: Image.Image, allowed: set[int]):
    resized = image.resize((224, 224), Image.Resampling.BILINEAR)
    tensor = np.asarray(resized, dtype=np.float32) / 255.0
    tensor = (tensor - np.array([0.485, 0.456, 0.406], dtype=np.float32)) / np.array([0.229, 0.224, 0.225], dtype=np.float32)
    tensor = np.transpose(tensor, (2, 0, 1))[None, ...].astype(np.float32)
    logits = np.asarray(classify_session.run(None, {classify_session.get_inputs()[0].name: tensor})[0][0], dtype=np.float64)
    shifted = logits - np.max(logits)
    probabilities = np.exp(shifted) / np.exp(shifted).sum()
    ranked = np.argsort(probabilities)[::-1]
    result = []
    for class_index in ranked:
        index = int(class_index)
        confidence = float(probabilities[index])
        if index in allowed and confidence > CLASSIFICATION_MIN_CONFIDENCE:
            result.append({"classIndex": index, "confidence": round(confidence, 6)})
            if len(result) == 3:
                break
    return result


@app.post("/infer")
def infer(file: UploadFile = File(...), allowed_class_indexes: str = Form(...)):
    if detect_session is None or classify_session is None:
        return error("SERVICE_UNAVAILABLE", "model files are not loaded", 503)
    try:
        allowed = {int(value) for value in json.loads(allowed_class_indexes)}
        data = file.file.read(10 * 1024 * 1024 + 1)
        if len(data) > 10 * 1024 * 1024:
            return error("INVALID_IMAGE", "image is too large")
        image = decode_image(data)
    except Exception:
        return error("INVALID_IMAGE", "invalid image")
    with lock:
        crop = detect_bird(image)
        if crop is None:
            return error("NO_BIRD", "no bird detected")
        candidates = classify(crop, allowed)
    if not candidates:
        return error("NO_SUPPORTED_SPECIES", "no supported species candidate")
    return {"modelVersion": MODEL_VERSION, "candidates": candidates}
