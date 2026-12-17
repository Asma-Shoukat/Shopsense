"use client";
export default function FormInput({
  label,
  name,
  hint,
  type = "text",
  value,
  onChange,
  options,
  min,
  max,
  step,
  required,
  placeholder,
  autoComplete,
}) {
  let control;
  if (type === "select") {
    control = (
      <select id={name} name={name} value={String(value)} onChange={(e) => onChange(e.target.value)}>
        {options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  } else if (type === "checkbox") {
    control = (
      <label className="switch">
        <input
          id={name}
          name={name}
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>{Boolean(value) ? "Yes" : "No"}</span>
      </label>
    );
  } else if (type === "range") {
    control = (
      <div className="range-row">
        <input
          id={name}
          name={name}
          type="range"
          min={min}
          max={max}
          step={step}
          value={Number(value)}
          onChange={(e) => onChange(e.target.value)}
        />
        <output>{Number(value)}</output>
      </div>
    );
  } else {
    control = (
      <input
        id={name}
        name={name}
        type={type}
        value={String(value)}
        min={min}
        max={max}
        step={step}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {control}
      {hint && <small className="muted">{hint}</small>}
    </div>
  );
}
