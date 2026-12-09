# OcuScan

AI-assisted ocular disease screening from fundus images — mobile application.

Two kinds of eye photo are supported, each with its own deep-learning model:

| Scan type | Photo | Conditions |
|---|---|---|
| **External** | Close-up photo of the eye from a phone camera | Normal, Conjunctivitis, Uveitis, Cataract, Eyelid Drooping |
| **Fundus** | Retina photo from an eye-clinic fundus camera | Normal, Diabetic Retinopathy, Glaucoma, Cataract, Age-related Macular Degeneration, Hypertensive Retinopathy, Pathological Myopia, Other abnormalities |

Each result includes a **Grad-CAM** heatmap. A doctor then reviews, confirms or corrects the result, and the patient sees the final diagnosis with recommendations.

The app is fully bilingual (**Arabic / English**) with right-to-left layout; the API returns medical guidance and error messages in the language sent in `Accept-Language`.

## Project structure

```
OcuScan/
├── ai/        Model training notebook (Google Colab)
├── backend/   REST API — FastAPI, SQLAlchemy, TensorFlow
└── mobile/    Mobile app — React Native, Expo, Expo Router
```

## 1. Train the model

1. Open `ai/OcuScan_Training.ipynb` in Google Colab and select a **T4 GPU** runtime.
2. Set `TASK` to `"fundus"` or `"external"` and run all cells (once per task).
3. Copy the exported `ocuscan_model.keras` and `model_meta.json` into `backend/models/fundus/` or `backend/models/external/`.
4. Install TensorFlow on the server: `pip install -r requirements-ml.txt`.

Without a trained model the API runs in **demo mode** and every result is flagged as such.

## 2. Run the backend

Requires Python 3.10+.

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- API documentation: http://localhost:8000/docs
- Default admin: `admin@ocuscan.app` / `Admin@12345` (change in `.env`)
- Tests: `pytest -v`

## 3. Run the mobile app

Requires Node.js 20+ and the **Expo Go** app on your phone.

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go (phone and computer on the same Wi-Fi). Press `w` to open the web version. If the app can't reach the API, set the address from **Server settings** on the login screen (`http://<computer-ip>:8000`).

## 4. Build an Android APK

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview
```

## Tech stack

| Layer | Technology |
|---|---|
| Model | TensorFlow / Keras, transfer learning (EfficientNetB0, VGG19, ResNet50), Grad-CAM |
| Datasets | ODIR-5K (fundus); Eye Diseases Image Dataset, Mendeley Data, DOI 10.17632/n9zp473wfw.2 (external) |
| Backend | FastAPI, SQLAlchemy, SQLite / PostgreSQL |
| Security | JWT, bcrypt, role-based access control, HMAC-signed media URLs |
| Mobile | React Native, Expo, Expo Router, TypeScript |

## Deployment

- **Backend** — Render (free web service), defined in `render.yaml`. Create it from the dashboard with **New → Blueprint** and this repository; set `ADMIN_PASSWORD` when prompted.
- **Web app** — GitHub Pages via `.github/workflows/pages.yml`. Set the repository variable `API_URL` to the Render service URL and select **GitHub Actions** as the Pages source.
