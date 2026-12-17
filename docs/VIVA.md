# ShopSense - Viva Preparation

## 30-second explanation
ShopSense takes a visitor's browsing behaviour (pages seen, time spent, bounce/exit rate, page value, month, visitor type...)
and a machine-learning model trained on 12,330 real shopping sessions predicts Purchase / No Purchase with a probability.
It is a full-stack app: Next.js frontend, FastAPI backend, MongoDB storage, JWT authentication and admin/user roles.

## The five AI stages (one file each, in backend/pipeline/)
1. **gather.py** - loads the UCI CSV, checks 18 columns, row count, dtypes, missing values.
2. **clean.py** - median/mode imputation (none needed here), removes exact duplicates and impossible values, reports IQR outliers but keeps them (real behaviour).
3. **features.py** - one-hot encodes categories (Month, Browser, Region...), scales numbers, adds TotalPages/TotalDuration; stratified 80/20 split; preprocessor fitted on train only.
4. **model.py** - Logistic Regression vs Random Forest, 5-fold CV on train, class weights for imbalance; best by test ROC-AUC is saved.
5. **evaluate.py** - accuracy, precision, recall, F1, confusion matrix, ROC-AUC + charts, saved as metrics.json.

## Likely questions
- **Why not just accuracy?** ~85% of sessions are "No Purchase", so always guessing No scores ~85%. Precision, recall, F1 and ROC-AUC show real skill.
- **What is data leakage and how did you avoid it?** Learning anything from test data. Scaler/encoder are fitted on training data only; inside cross-validation they are re-fitted per fold using a scikit-learn Pipeline.
- **Why one-hot encode Browser/Region?** They are labels, not quantities - Browser 2 is not "twice" Browser 1.
- **Why keep outliers?** A very long session or high page value is genuine behaviour, not a data error.
- **Why class_weight="balanced"?** Only ~15% are buyers; it stops the model ignoring the minority class.
- **How is the probability produced?** `model.predict_proba(X)[:,1]` - the model's estimated chance of the Purchase class; >= 0.5 => Purchase.
- **How do you secure the API?** bcrypt hashes, JWT bearer tokens, `get_current_user` and `require_admin` dependencies, Pydantic validation, restricted CORS, secrets in .env.
- **How do you stop users reading others' predictions?** Every history query filters by `user_id` of the token owner; foreign IDs return 404.
- **SSG vs ISR vs CSR?** SSG: built once (landing, docs). ISR: static but regenerated every 60 s (leaderboard). CSR: rendered in browser with API data (dashboard, predict, history, metrics, login, admin).
- **Which hooks and why?** useState (forms), useEffect (fetch on load), useContext via AuthContext/useAuth (share logged-in user without prop drilling), custom hooks useAuth and usePredictions.
- **Limitations?** One shop's data, imbalance, features come from analytics, predicts tendency not certainty.
- **Future work?** Real shop integration, gradient boosting, SHAP explanations, scheduled retraining.
