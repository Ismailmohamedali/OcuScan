import hashlib
import json
import logging
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image

log = logging.getLogger("ocuscan.ml")

TASKS = ("fundus", "external")

DEFAULT_CLASSES = {
    "fundus": ["Normal", "Diabetic Retinopathy", "Glaucoma", "Cataract",
               "AMD", "Hypertensive Retinopathy", "Pathological Myopia", "Other"],
    "external": ["Normal", "Conjunctivitis", "Uveitis", "Cataract", "Eyelid Drooping"],
}


@dataclass
class Prediction:
    label: str
    confidence: float
    probabilities: dict[str, float]
    heatmap: np.ndarray
    model_version: str
    is_demo: bool


def jet_colormap(x: np.ndarray) -> np.ndarray:
    r = np.clip(1.5 - np.abs(4 * x - 3), 0, 1)
    g = np.clip(1.5 - np.abs(4 * x - 2), 0, 1)
    b = np.clip(1.5 - np.abs(4 * x - 1), 0, 1)
    return (np.stack([r, g, b], axis=-1) * 255).astype(np.float32)


def make_overlay(image: Image.Image, heatmap: np.ndarray, alpha: float = 0.6) -> Image.Image:
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32)
    heat = Image.fromarray((heatmap * 255).astype(np.uint8)).resize(image.size, Image.BILINEAR)
    h = np.asarray(heat, dtype=np.float32) / 255.0
    colored = jet_colormap(h)
    a = (alpha * np.clip(h * 1.5, 0, 1))[..., None]
    out = rgb * (1 - a) + colored * a
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


class Predictor:
    def __init__(self, model_dir: Path, task: str = "fundus"):
        self.task = task
        self.model_dir = Path(model_dir)
        self.model = None
        self.meta = {"arch": "demo", "img_size": 224, "class_names": DEFAULT_CLASSES[task]}
        self._load()

    @property
    def is_demo(self) -> bool:
        return self.model is None

    @property
    def class_names(self) -> list[str]:
        return self.meta["class_names"]

    @property
    def version(self) -> str:
        return "demo" if self.is_demo else f"{self.task}-{self.meta['arch']}-v1"

    def info(self) -> dict:
        return {"task": self.task, "mode": "demo" if self.is_demo else "real", "version": self.version,
                "classes": self.class_names, "test_metrics": self.meta.get("test_metrics")}

    def _load(self):
        model_path = self.model_dir / "ocuscan_model.keras"
        meta_path = self.model_dir / "model_meta.json"
        if not (model_path.exists() and meta_path.exists()):
            log.warning("No trained %s model in %s → running in DEMO mode", self.task, self.model_dir)
            return
        import keras
        self.meta = json.loads(meta_path.read_text())
        self.model = keras.models.load_model(model_path, compile=False)
        apps = keras.applications
        self._preprocess = {
            "efficientnetb0": apps.efficientnet.preprocess_input,
            "vgg19": apps.vgg19.preprocess_input,
            "resnet50": apps.resnet50.preprocess_input,
        }[self.meta["arch"]]
        conv = self.model.get_layer(self.meta["last_conv_layer"]).output
        self._grad_model = keras.Model(self.model.input, [conv, self.model.output])
        log.info("Loaded real model: %s", self.version)

    def predict(self, image: Image.Image) -> Prediction:
        return self._predict_demo(image) if self.is_demo else self._predict_real(image)

    def _predict_real(self, image: Image.Image) -> Prediction:
        import tensorflow as tf
        size = self.meta["img_size"]
        x = np.asarray(image.convert("RGB").resize((size, size)), dtype=np.float32)[None]
        x = self._preprocess(x)

        with tf.GradientTape() as tape:
            conv_out, preds = self._grad_model(x, training=False)
            idx = int(tf.argmax(preds[0]))
            score = preds[:, idx]
        grads = tape.gradient(score, conv_out)
        weights = tf.reduce_mean(grads, axis=(0, 1, 2))
        cam = tf.maximum(tf.reduce_sum(conv_out[0] * weights, axis=-1), 0)
        cam = (cam / (tf.reduce_max(cam) + 1e-8)).numpy()

        probs = preds[0].numpy().astype(float)
        return Prediction(
            label=self.class_names[idx], confidence=float(probs[idx]),
            probabilities={n: round(float(p), 4) for n, p in zip(self.class_names, probs)},
            heatmap=cam, model_version=self.version, is_demo=False)

    def _predict_demo(self, image: Image.Image) -> Prediction:
        small = np.asarray(image.convert("L").resize((32, 32)))
        seed = int(hashlib.sha256(small.tobytes()).hexdigest()[:8], 16)
        rng = np.random.default_rng(seed)
        probs = rng.dirichlet(np.ones(len(self.class_names)) * 0.6)
        idx = int(probs.argmax())
        yy, xx = np.mgrid[0:14, 0:14]
        cy, cx = rng.uniform(5, 9), rng.uniform(3, 11)
        cam = np.exp(-((yy - cy) ** 2 + (xx - cx) ** 2) / 8.0)
        return Prediction(
            label=self.class_names[idx], confidence=float(probs[idx]),
            probabilities={n: round(float(p), 4) for n, p in zip(self.class_names, probs)},
            heatmap=cam / cam.max(), model_version=self.version, is_demo=True)


_predictors: dict[str, Predictor] = {}


def model_dir_for(task: str, base: Path) -> Path:
    base = Path(base)
    if task == "fundus" and (base / "ocuscan_model.keras").exists():
        return base
    return base / task


def get_predictor(task: str = "fundus") -> Predictor:
    if task not in TASKS:
        raise ValueError(f"Unknown task {task}")
    if task not in _predictors:
        from ..config import settings
        _predictors[task] = Predictor(model_dir_for(task, settings.MODEL_DIR), task)
    return _predictors[task]


def all_models_info() -> dict:
    return {task: get_predictor(task).info() for task in TASKS}
