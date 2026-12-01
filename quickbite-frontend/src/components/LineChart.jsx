const WIDTH = 480;
const HEIGHT = 160;
const PAD = 20;

export default function LineChart({ title, labels, series }) {
  const max = Math.max(1, ...series.flatMap((line) => line.values));
  const x = (index) => PAD + (index * (WIDTH - 2 * PAD)) / Math.max(1, labels.length - 1);
  const y = (value) => HEIGHT - PAD - (value / max) * (HEIGHT - 2 * PAD);

  return (
    <section>
      <h3>{title}</h3>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ width: '100%' }} role="img" aria-label={title}>
        <text x="2" y="10" fontSize="9" fill="currentColor">{max}</text>
        {series.map((line) => (
          <polyline
            key={line.name}
            fill="none"
            stroke={line.color}
            strokeWidth="2"
            points={line.values.map((value, index) => `${x(index)},${y(value)}`).join(' ')}
          />
        ))}
        {labels.map((label, index) => (index % 3 === 0 ? (
          <text key={label} x={x(index)} y={HEIGHT - 4} fontSize="9" textAnchor="middle" fill="currentColor">{label}</text>
        ) : null))}
      </svg>
      <p>
        {series.map((line) => (
          <span key={line.name} style={{ color: line.color, marginRight: 12 }}>● {line.name}</span>
        ))}
      </p>
    </section>
  );
}