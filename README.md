# ShopSense — AI-Powered Purchase Intention Predictor

ShopSense is a full-stack machine learning web application that predicts whether an online shopping visitor is likely to **complete a purchase** (`Purchase` / `No Purchase`) and reports a live **purchase probability** computed directly from `model.predict_proba()`.

Built on the **UCI Online Shoppers Purchasing Intention Dataset** (12,330 real browsing sessions across 17 features), ShopSense pairs a 5-stage scikit-learn pipeline and FastAPI backend with a Next.js App Router dashboard, MongoDB persistence, and JWT role-based authentication.

> Every prediction, probability score, evaluation metric, and chart in the application is produced by the trained ML model — nothing is hardcoded or randomized.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Next.js 14 (App Router), React 18 (JSX), Chart.js (`react-chartjs-2`) |
| **Backend** | FastAPI, Pydantic v2, Uvicorn |
| **Machine Learning** | scikit-learn, pandas, NumPy, joblib, matplotlib |
| **Database** | MongoDB (`pymongo`) |
| **Auth & Security** | JWT (`PyJWT` / OAuth2 password flow), `bcrypt`, CORS, RBAC |
| **Testing** | `pytest`, `httpx`, `mongomock` |

---

## Features

- **Live Prediction Workspace**: Enter 17 visitor session metrics (or load built-in *Engaged shopper* / *Quick browser* presets) to receive a `Purchase` / `No Purchase` verdict, probability bar, and behavioral signal breakdown.
- **5-Stage Modular AI Pipeline**: Clean separation of data gathering, cleaning, feature engineering, model comparison (Logistic Regression vs. Random Forest with 5-fold stratified cross-validation), and evaluation.
- **Zero Data Leakage**: `ColumnTransformer` (standard scaling + one-hot encoding) is fitted on the training split only and inside each cross-validation fold via a scikit-learn `Pipeline`.
- **Prediction History & Isolation**: Search, filter by outcome, paginate, annotate with notes, and delete predictions — strictly scoped per authenticated user.
- **Interactive Model Metrics**: Inspect Accuracy, Precision, Recall, F1-score, Confusion Matrix, ROC Curve, and Model Comparison charts for all trained candidate models.
- **Public ISR Leaderboard & SSG Docs**: Public `/leaderboard` (ISR, 60s revalidation) and `/documentation` (SSG) routes.
- **Admin Dashboard**: View platform stats, manage user roles (`user` / `admin`), audit predictions, and reload or retrain the production model from the UI.

---

## Project Structure

```text
ShopSense-Web/
├── backend/
│   ├── main.py                  # FastAPI entry point, CORS, lifespan startup
│   ├── config.py                # Environment configuration
│   ├── database.py              # MongoDB client & index setup
│   ├── requirements.txt         # Python dependencies
│   ├── pytest.ini               # Pytest configuration
│   ├── .env.example             # Sample backend environment variables
│   ├── auth/
│   │   ├── deps.py              # get_current_user, require_admin dependencies
│   │   └── security.py          # bcrypt hashing & JWT token helpers
│   ├── pipeline/
│   │   ├── constants.py         # Feature schema & column groups
│   │   ├── gather.py            # Stage 1: Load & validate UCI dataset
│   │   ├── clean.py             # Stage 2: Imputation, deduplication, IQR outlier report
│   │   ├── features.py          # Stage 3: Feature engineering, 80/20 split, preprocessor
│   │   ├── model.py             # Stage 4: 5-fold CV, Logistic Regression vs. Random Forest
│   │   ├── evaluate.py          # Stage 5: Test metrics, metrics.json & matplotlib charts
│   │   └── run_all.py           # End-to-end pipeline runner
│   ├── routes/
│   │   ├── auth.py              # /auth/register, /auth/login, /auth/me
│   │   ├── predict.py           # /predict
│   │   ├── history.py           # /history CRUD & summary
│   │   ├── metrics.py           # /metrics, /metrics/model, /public/leaderboard
│   │   └── admin.py             # /admin/* endpoints
│   ├── schemas/                 # Pydantic request & response models
│   ├── services/                # ModelService (model loading, inference, DB sync)
│   ├── scripts/
│   │   └── download_dataset.py  # Downloads official UCI dataset CSV
│   ├── data/                    # raw/ and processed/ data folders (git-ignored CSVs)
│   ├── saved_models/            # Trained joblib models, metrics.json, charts (git-ignored)
│   └── tests/                   # API and ML pipeline test suite
├── frontend/
│   ├── app/                     # Next.js App Router pages (SSG, ISR, CSR)
│   ├── components/              # Reusable UI, chart, form, and layout components
│   ├── context/                 # AuthContext provider
│   ├── hooks/                   # useAuth, usePredictions
│   ├── services/                # Fetch API wrapper & token storage
│   ├── styles/                  # Global stylesheets
│   ├── .env.local.example       # Sample frontend environment variables
│   ├── next.config.mjs          # Next.js configuration
│   └── package.json             # Frontend dependencies & scripts
├── docs/
│   ├── VIVA.md                  # Architecture & ML pipeline Q&A notes
│   └── screenshots/             # Directory for application screenshots
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites

- **Python** 3.10+
- **Node.js** 18+ (LTS) and **npm**
- **MongoDB** (local Community Server on `mongodb://localhost:27017` or a MongoDB Atlas URI)

### 1. Backend Setup

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```

> **Note:** On macOS/Linux, activate the environment with `source venv/bin/activate` and use `cp .env.example .env`.  
> Edit `backend/.env` to set a strong `SECRET_KEY`, your `MONGO_URI`, and update the default `ADMIN_EMAIL` / `ADMIN_PASSWORD` if desired.

**Download the dataset** (saves to `backend/data/raw/online_shoppers_intention.csv`):

```powershell
python scripts/download_dataset.py
```

If UCI is unreachable, download the CSV manually from the [UCI Machine Learning Repository](https://archive.ics.uci.edu/dataset/468/online+shoppers+purchasing+intention+dataset) and place it at `backend/data/raw/online_shoppers_intention.csv`.

**Train the model** (runs all 5 ML pipeline stages):

```powershell
python -m pipeline.run_all
```

This generates `backend/data/processed/` and `backend/saved_models/` (trained models, `preprocessor.joblib`, `model_info.json`, `metrics.json`, and evaluation plots in `charts/`). Individual stages can also be run via `python -m pipeline.gather`, `.clean`, `.features`, `.model`, or `.evaluate`.

**Start the API server:**

```powershell
uvicorn main:app --reload
```

- API base URL: `http://localhost:8000`
- Interactive Swagger docs: `http://localhost:8000/docs`

### 2. Frontend Setup

Open a second terminal:

```powershell
cd frontend
copy .env.local.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000` in your browser. (To test production SSG/ISR behavior, run `npm run build` followed by `npm start`.)

---

## Running Tests

The backend includes 12 automated tests covering dataset validation, cleaning, leak-free splitting, training/evaluation outputs, auth/JWT flows, role-based access control, prediction persistence, history CRUD, and per-user data isolation. Tests use synthetic session data and `mongomock`, so they run without MongoDB or the UCI CSV.

```powershell
cd backend
pytest
```

---

## Sample Prediction Inputs

You can use the **Engaged shopper** or **Quick browser** preset buttons in the Prediction Workspace (`/dashboard/predict`), or enter values manually:

| Feature | Engaged Shopper | Quick Browser |
|---|---|---|
| `ProductRelated` / `ProductRelated_Duration` | `55` / `2200` | `2` / `20` |
| `BounceRates` / `ExitRates` | `0.004` / `0.012` | `0.2` / `0.2` |
| `PageValues` | `28` | `0` |
| `VisitorType`, `Month` | `Returning_Visitor`, `Nov` | `New_Visitor`, `Mar` |

---

## Next.js Rendering Strategies

| Route(s) | Strategy | Purpose |
|---|---|---|
| `/`, `/documentation` | **SSG** | Static informational content built once at build time |
| `/leaderboard` | **ISR** (`revalidate = 60`) | Public model leaderboard regenerated at most once every 60s |
| `/login`, `/register`, `/dashboard/*`, `/admin` | **CSR** | Authenticated, user-specific views fetched in the browser with JWT |

---

## API Overview

| Method & Endpoint | Access | Description |
|---|---|---|
| `GET /` | Public | Health check and model readiness status |
| `POST /auth/register` | Public | Register a new account (`role = "user"`) |
| `POST /auth/login` | Public | OAuth2 password login returning a JWT bearer token |
| `GET /auth/me` | Authenticated | Get the current user profile |
| `POST /predict` | Authenticated | Run ML inference on a visitor session and save to history |
| `GET /history` | Authenticated | Search, filter, and paginate your saved predictions |
| `GET /history/summary` | Authenticated | Total counts and 5 most recent predictions |
| `GET /history/{id}` | Authenticated | Fetch details for a single owned prediction |
| `PUT /history/{id}` | Authenticated | Update the user note on a saved prediction |
| `DELETE /history/{id}` | Authenticated | Delete a saved prediction |
| `GET /metrics` | Authenticated | Full evaluation metrics, confusion matrices, and ROC curves |
| `GET /metrics/model` | Authenticated | Active production model metadata |
| `GET /public/leaderboard` | Public | Ranked model leaderboard for the ISR page |
| `GET /admin/users` | Admin | List all users and prediction counts |
| `PUT /admin/users/{id}/role` | Admin | Promote or demote a user's role |
| `DELETE /admin/users/{id}` | Admin | Delete a user and their predictions |
| `GET /admin/predictions` | Admin | Paginated list of all predictions across users |
| `GET /admin/stats` | Admin | System-wide counts and loaded model status |
| `POST /admin/reload-model` | Admin | Reload saved model artifacts from disk |
| `POST /admin/retrain` | Admin | Re-run the full pipeline on the server dataset |

MongoDB collections: `users`, `predictions`, `metrics`.

---

## Security Highlights

- **Password hashing**: `bcrypt` with 72-byte safe handling
- **Authentication**: Stateless JWT (`HS256`) via OAuth2 Bearer tokens
- **Authorization**: `get_current_user` and `require_admin` FastAPI dependencies (`401`/`403`)
- **Data isolation**: History endpoints scope every query by `user_id` and return `404` for unauthorized IDs
- **Input validation**: Strict Pydantic constraints on all session features, notes, and credentials
- **Privilege protection**: Public `/auth/register` always assigns `"user"` role; admins cannot demote or delete themselves
- **Secrets management**: Environment variables loaded from git-ignored `.env` / `.env.local` files

---

## Dataset Attribution

Sakar, C. & Kastro, Y. (2018). *Online Shoppers Purchasing Intention Dataset* [Dataset]. UCI Machine Learning Repository.  
DOI: `10.24432/C5F88Q` — Licensed under **CC BY 4.0**.  
Introductory paper: Sakar et al. (2019), *Neural Computing and Applications*, `doi:10.1007/s00521-018-3523-0`.
