// RENDERING: SSG - static content, built once at build time.
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
const features = [
  [
    "Administrative / Administrative_Duration",
    "Number of account-type pages visited and time spent on them.",
  ],
  [
    "Informational / Informational_Duration",
    "Number of information pages (about, contact) visited and time spent.",
  ],
  ["ProductRelated / ProductRelated_Duration", "Number of product pages visited and time spent."],
  ["BounceRates", "Share of visits that left after viewing only one page."],
  ["ExitRates", "Share of page views that were the last page of the session."],
  ["PageValues", "Average value of pages the visitor saw before a purchase."],
  ["SpecialDay", "Closeness of the visit to a special day (0 to 1)."],
  ["Month, VisitorType, Weekend", "When the visit happened and whether the visitor is new or returning."],
  ["OperatingSystems, Browser, Region, TrafficType", "Coded technical and traffic-source details."],
];
export default function DocumentationPage() {
  return (
    <>
      <Navbar />
      <article className="doc">
        <h1>Documentation</h1>
        <p className="muted">Everything about ShopSense in plain language.</p>

        <h2>What is ShopSense?</h2>
        <p>
          ShopSense is a web application that predicts whether a visitor to an online shop is likely to{" "}
          <strong>make a purchase</strong>, based only on how they browsed. You enter the details of a
          browsing session and the AI returns <em>Purchase</em> or
          <em> No Purchase</em> together with a probability, for example &quot;Likely to Purchase - 82%&quot;.
        </p>

        <h2>The problem it solves</h2>
        <p>
          Online shops get many visitors, but only a small share buy anything (about 15% in our data). If a
          business can tell early which visitors are likely to buy, it can focus offers and support on the
          right people. ShopSense is a standalone analytics tool; it is not a shop (no cart or payments).
        </p>

        <h2>Dataset</h2>
        <p>
          <strong>Online Shoppers Purchasing Intention Dataset</strong>, UCI Machine Learning Repository.
          12,330 sessions, 17 features, and the target <code>Revenue</code> (TRUE = purchase). Each session is
          from a different user over one year. Credit: Sakar, C. &amp; Kastro, Y. (2018), DOI 10.24432/C5F88Q,
          licensed CC BY 4.0.
        </p>
        <h3>Input features</h3>
        <table>
          <tbody>
            {features.map(([n, d]) => (
              <tr key={n}>
                <td>
                  <code>{n}</code>
                </td>
                <td>{d}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2>AI pipeline</h2>
        <ol>
          <li>
            <strong>Data gathering</strong> - load the CSV and check columns, row count, data types and
            missing values.
          </li>
          <li>
            <strong>Data cleaning</strong> - handle missing values, drop exact duplicates and impossible
            values, and report outliers (using the IQR rule) without deleting genuine behaviour.
          </li>
          <li>
            <strong>Feature engineering</strong> - one-hot encode categories, scale numbers, add TotalPages
            and TotalDuration. The preprocessing is learned from the training data only, to avoid data
            leakage.
          </li>
          <li>
            <strong>Model training</strong> - an 80/20 stratified split; Logistic Regression and Random Forest
            are trained and compared with 5-fold cross-validation.
          </li>
          <li>
            <strong>Evaluation</strong> - accuracy, precision, recall, F1, confusion matrix and ROC-AUC on the
            unseen 20%.
          </li>
        </ol>

        <h2>Machine-learning models</h2>
        <p>
          <strong>Logistic Regression</strong> is a simple, fast model that learns a weighted score for each
          feature.
          <strong> Random Forest</strong> combines hundreds of decision trees and can capture more complex
          patterns. The one with the higher ROC-AUC on the test set is used for predictions.
        </p>

        <h2>Evaluation metrics</h2>
        <ul>
          <li>
            <strong>Accuracy</strong> - share of all predictions that were right.
          </li>
          <li>
            <strong>Precision</strong> - when it predicts Purchase, how often that is right.
          </li>
          <li>
            <strong>Recall</strong> - how many real buyers it finds.
          </li>
          <li>
            <strong>F1-score</strong> - balance of precision and recall.
          </li>
          <li>
            <strong>ROC-AUC</strong> - how well buyers are separated from non-buyers (1.0 perfect, 0.5
            guessing).
          </li>
        </ul>

        <h2>Rendering strategies used</h2>
        <table>
          <thead>
            <tr>
              <th>Page</th>
              <th>Strategy</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>/ (landing), /documentation</td>
              <td>SSG - static HTML built once</td>
            </tr>
            <tr>
              <td>/leaderboard</td>
              <td>ISR - static, re-generated every 60 seconds</td>
            </tr>
            <tr>
              <td>/login, /register, /dashboard/*, /admin</td>
              <td>CSR - rendered in the browser with data from the API</td>
            </tr>
          </tbody>
        </table>

        <h2>Limitations</h2>
        <ul>
          <li>The data comes from a single (unnamed) shop, so the model may not transfer to other shops.</li>
          <li>The data is imbalanced (few purchases), so precision and recall matter more than accuracy.</li>
          <li>
            Features such as Page Value are only known after pages are scored by analytics, so this is not a
            live tracker.
          </li>
          <li>It predicts a tendency, not a certainty. Do not use it to make decisions about individuals.</li>
        </ul>

        <h2>Future improvements</h2>
        <ul>
          <li>Connect to real shop analytics to score sessions automatically.</li>
          <li>Try gradient boosting and tune hyper-parameters.</li>
          <li>Explain each prediction with feature-importance (e.g. SHAP).</li>
          <li>Schedule automatic re-training as new data arrives.</li>
        </ul>
      </article>
      <Footer />
    </>
  );
}
