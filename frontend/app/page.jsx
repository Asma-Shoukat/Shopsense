// RENDERING: SSG - this page has no dynamic data, so Next.js builds it once as static HTML.
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
const steps = [
  [
    "Enter session data",
    "Type in (or simulate) how a visitor browsed: pages viewed, time spent, bounce and exit rates, month, visitor type.",
  ],
  [
    "The AI analyses it",
    "A model trained on 12,330 real shopping sessions looks for the same patterns buyers showed in the past.",
  ],
  [
    "Get the prediction",
    "You receive Purchase / No Purchase and a probability score, saved in your history.",
  ],
];
const features = [
  [
    "Real ML model",
    "Logistic Regression and Random Forest are trained and compared; the best one makes predictions.",
  ],
  ["Probability score", "Not just yes/no - see how confident the model is, straight from predict_proba."],
  ["Prediction history", "Search, filter, annotate and delete your past predictions."],
  [
    "Transparent metrics",
    "Accuracy, precision, recall, F1, confusion matrix and ROC curve of the real trained model.",
  ],
  ["Secure accounts", "JWT login, hashed passwords and separate user / admin roles."],
  ["Admin tools", "Manage users, inspect all predictions, reload or retrain the model."],
];
const pipeline = ["Data Gathering", "Data Cleaning", "Feature Engineering", "Model Training", "Evaluation"];
export default function Home() {
  return (
    <>
      <Navbar />
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="badge">AI-powered analytics</span>
            <h1>Know who will buy before they leave.</h1>
            <p className="lead">
              ShopSense predicts whether an online shopping visitor is likely to make a purchase, using only
              their browsing behaviour and a machine-learning model trained on real shopping sessions.
            </p>
            <div className="cta-row">
              <Link href="/register" className="btn btn-primary btn-lg">
                Get started - Register
              </Link>
              <Link href="/login" className="btn btn-ghost btn-lg">
                Login
              </Link>
            </div>
          </div>
          <div className="card hero-card">
            <div className="muted small">Example result</div>
            <h3>Purchase Intention</h3>
            <div className="big">Likely to Purchase</div>
            <div className="bar">
              <div className="bar-fill" style={{ width: "82%" }} />
            </div>
            <p className="muted small">
              Illustration only. In the app, every probability is computed live by the trained model.
            </p>
          </div>
        </div>
      </section>

      <section className="block">
        <div className="container">
          <div className="section-title">
            <h2>How the AI prediction works</h2>
          </div>
          <div className="grid grid-3">
            {steps.map(([t, d], i) => (
              <div className="card" key={t}>
                <div className="step-num">{i + 1}</div>
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="block alt">
        <div className="container">
          <div className="section-title">
            <h2>Features</h2>
          </div>
          <div className="grid grid-3">
            {features.map(([t, d]) => (
              <div className="card" key={t}>
                <h3>{t}</h3>
                <p className="muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="block">
        <div className="container grid grid-2">
          <div className="card">
            <h2>The dataset</h2>
            <p>
              ShopSense learns from the <strong>Online Shoppers Purchasing Intention Dataset</strong> (UCI
              Machine Learning Repository): 12,330 shopping sessions, each from a different user over one
              year, with 17 behaviour features. Only about 15% of sessions ended in a purchase.
            </p>
            <p className="muted small">Sakar &amp; Kastro (2018), DOI 10.24432/C5F88Q, CC BY 4.0.</p>
          </div>
          <div className="card">
            <h2>AI pipeline</h2>
            <ol>
              {pipeline.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
            <p className="muted small">
              Each stage is a separate Python module.{" "}
              <Link href="/documentation">Read the documentation</Link>.
            </p>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
