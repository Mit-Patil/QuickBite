export default function BarChart({ title, items, height = 160, labelEvery = 1 }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <section>
      <h3>{title}</h3>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height }}>
        {items.map((item) => (
          <div
            key={item.label}
            title={`${item.label}: ${item.value}`}
            style={{ flex: 1, height: `${(item.value / max) * 100}%`, minHeight: item.value > 0 ? 2 : 0, background: 'currentColor' }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 2 }}>
        {items.map((item, index) => (
          <span key={item.label} style={{ flex: 1, fontSize: 10, textAlign: 'center' }}>
            {index % labelEvery === 0 ? item.label : ''}
          </span>
        ))}
      </div>
    </section>
  );
}