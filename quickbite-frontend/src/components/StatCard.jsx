export default function StatCard({ label, value, hint }) {
  return (
    <div>
      <p>{label}</p>
      <strong>{value}</strong>
      {hint && <p>{hint}</p>}
    </div>
  );
}