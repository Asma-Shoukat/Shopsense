"use client";
// RENDERING: CSR
import { useState } from "react";
import FormInput from "@/components/FormInput";
import ErrorMessage from "@/components/ErrorMessage";
import PredictionResult from "@/components/PredictionResult";
import { api } from "@/services/api";
const MONTHS = ["Feb", "Mar", "May", "June", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const range = (n) => Array.from({ length: n }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
const DEFAULTS = {
  Administrative: 0,
  Administrative_Duration: 0,
  Informational: 0,
  Informational_Duration: 0,
  ProductRelated: 10,
  ProductRelated_Duration: 300,
  BounceRates: 0.02,
  ExitRates: 0.04,
  PageValues: 0,
  SpecialDay: 0,
  Month: "May",
  OperatingSystems: 2,
  Browser: 2,
  Region: 1,
  TrafficType: 2,
  VisitorType: "Returning_Visitor",
  Weekend: false,
};
// Example sessions to try. These are only INPUTS - the result always comes from the model.
const EXAMPLES = {
  "Engaged shopper": {
    ...DEFAULTS,
    Administrative: 3,
    Administrative_Duration: 90,
    Informational: 1,
    Informational_Duration: 40,
    ProductRelated: 55,
    ProductRelated_Duration: 2200,
    BounceRates: 0.004,
    ExitRates: 0.012,
    PageValues: 28,
    Month: "Nov",
  },
  "Quick browser": {
    ...DEFAULTS,
    ProductRelated: 2,
    ProductRelated_Duration: 20,
    BounceRates: 0.2,
    ExitRates: 0.2,
    PageValues: 0,
    VisitorType: "New_Visitor",
    Month: "Mar",
  },
};
export default function PredictPage() {
  const [form, setForm] = useState(DEFAULTS);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // Update one field. Numbers are converted from text; text and boolean fields are kept as-is.
  function setField(key, numeric) {
    return (v) => setForm((f) => ({ ...f, [key]: numeric ? (v === "" ? 0 : Number(v)) : v }));
  }
  function validate() {
    const nonNeg = [
      "Administrative",
      "Administrative_Duration",
      "Informational",
      "Informational_Duration",
      "ProductRelated",
      "ProductRelated_Duration",
      "PageValues",
    ];
    for (const k of nonNeg)
      if (Number(form[k]) < 0 || Number.isNaN(Number(form[k])))
        return `${k.replace("_", " ")} must be 0 or more.`;
    for (const k of ["BounceRates", "ExitRates", "SpecialDay"])
      if (form[k] < 0 || form[k] > 1) return `${k} must be between 0 and 1.`;
    return "";
  }
  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    const problem = validate();
    if (problem) return setError(problem);
    setBusy(true);
    try {
      setResult(await api.predict(form));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prediction failed");
    } finally {
      setBusy(false);
    }
  }
  const num = (name, label, hint, step = 1, max) => (
    <FormInput
      label={label}
      name={name}
      type="number"
      min={0}
      max={max}
      step={step}
      value={form[name]}
      onChange={setField(name, true)}
      hint={hint}
    />
  );
  return (
    <div className="stack">
      <div className="page-head">
        <h1 style={{ fontSize: "1.9rem" }}>Prediction Workspace</h1>
        <p className="muted">Describe a visitor session and the AI will estimate whether they will buy.</p>
      </div>
      <div className="row">
        <span className="small muted">Try an example:</span>
        {Object.entries(EXAMPLES).map(([name, ex]) => (
          <button
            key={name}
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setForm(ex);
              setResult(null);
            }}
          >
            {name}
          </button>
        ))}
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setForm(DEFAULTS);
            setResult(null);
          }}
        >
          Reset
        </button>
      </div>

      <div className="predict-layout">
        <form className="card" onSubmit={onSubmit} noValidate>
          <div className="form-grid">
            <div className="fieldset-title">Pages visited &amp; time spent</div>
            {num("Administrative", "Administrative pages", "Account / login type pages viewed")}
            {num("Administrative_Duration", "Administrative duration (sec)", "Total time on those pages", 1)}
            {num("Informational", "Informational pages", "About / contact / help pages viewed")}
            {num("Informational_Duration", "Informational duration (sec)", "Total time on those pages", 1)}
            {num("ProductRelated", "Product pages", "Product pages viewed")}
            {num("ProductRelated_Duration", "Product duration (sec)", "Total time on product pages", 1)}

            <div className="fieldset-title">Google Analytics metrics</div>
            <FormInput
              label="Bounce rate"
              name="BounceRates"
              type="range"
              min={0}
              max={0.2}
              step={0.005}
              value={form.BounceRates}
              onChange={setField("BounceRates", true)}
              hint="Share of visits that leave after one page (0-0.2)"
            />
            <FormInput
              label="Exit rate"
              name="ExitRates"
              type="range"
              min={0}
              max={0.2}
              step={0.005}
              value={form.ExitRates}
              onChange={setField("ExitRates", true)}
              hint="Share of page views that were the last (0-0.2)"
            />
            {num("PageValues", "Page value", "Average value of pages seen before a purchase", 0.5)}
            <FormInput
              label="Special day closeness"
              name="SpecialDay"
              type="range"
              min={0}
              max={1}
              step={0.2}
              value={form.SpecialDay}
              onChange={setField("SpecialDay", true)}
              hint="Nearness to e.g. Valentine's / Mother's Day (0-1)"
            />

            <div className="fieldset-title">Visitor &amp; technical details</div>
            <FormInput
              label="Month"
              name="Month"
              type="select"
              value={form.Month}
              onChange={setField("Month", false)}
              options={MONTHS.map((m) => ({ value: m, label: m }))}
            />
            <FormInput
              label="Visitor type"
              name="VisitorType"
              type="select"
              value={form.VisitorType}
              onChange={setField("VisitorType", false)}
              options={[
                { value: "Returning_Visitor", label: "Returning visitor" },
                { value: "New_Visitor", label: "New visitor" },
                { value: "Other", label: "Other" },
              ]}
            />
            <FormInput
              label="Weekend visit"
              name="Weekend"
              type="checkbox"
              value={form.Weekend}
              onChange={setField("Weekend", false)}
            />
            <FormInput
              label="Operating system"
              name="OperatingSystems"
              type="select"
              value={form.OperatingSystems}
              onChange={setField("OperatingSystems", true)}
              options={range(8)}
              hint="Coded 1-8"
            />
            <FormInput
              label="Browser"
              name="Browser"
              type="select"
              value={form.Browser}
              onChange={setField("Browser", true)}
              options={range(13)}
              hint="Coded 1-13"
            />
            <FormInput
              label="Region"
              name="Region"
              type="select"
              value={form.Region}
              onChange={setField("Region", true)}
              options={range(9)}
              hint="Coded 1-9"
            />
            <FormInput
              label="Traffic type"
              name="TrafficType"
              type="select"
              value={form.TrafficType}
              onChange={setField("TrafficType", true)}
              options={range(20)}
              hint="Coded 1-20 (how the visitor arrived)"
            />
          </div>
          <ErrorMessage message={error} />
          <button className="btn btn-primary btn-lg" disabled={busy}>
            {busy ? "Analysing..." : "Predict Purchase Intention"}
          </button>
        </form>

        <div className="sticky-col">
          {result ? (
            <PredictionResult record={result} />
          ) : (
            <div className="card">
              <h3>Result</h3>
              <p className="muted">
                Fill in the form and press <strong>Predict Purchase Intention</strong>. The result appears
                here and is saved to your history.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
