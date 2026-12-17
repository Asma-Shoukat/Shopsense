export default function ErrorMessage({ message, kind = "error" }) {
  if (!message) return null;
  return (
    <div className={`alert alert-${kind}`} role={kind === "error" ? "alert" : "status"}>
      {message}
    </div>
  );
}
