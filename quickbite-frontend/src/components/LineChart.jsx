import Panel from './Panel';
import styles from './LineChart.module.css';

const WIDTH = 480;
const HEIGHT = 170;
const PAD = 22;

export default function LineChart({ title, labels, series }) {
  const max = Math.max(1, ...series.flatMap((line) => line.values));
  const isEmpty = series.every((line) => line.values.every((value) => value === 0));
  const x = (index) => PAD + (index * (WIDTH - 2 * PAD)) / Math.max(1, labels.length - 1);
  const y = (value) => HEIGHT - PAD - (value / max) * (HEIGHT - 2 * PAD);

  return (
    <Panel title={title}>
      {isEmpty ? (
        <p className={styles.empty}>No rider activity recorded for this month yet.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} className={styles.svg} role="img" aria-label={title}>
            <line x1={PAD} x2={WIDTH - PAD} y1={y(0)} y2={y(0)} className={styles.axis} />
            <line x1={PAD} x2={WIDTH - PAD} y1={y(max)} y2={y(max)} className={styles.guide} />
            <text x={PAD} y={y(max) - 5} className={styles.text}>{max}</text>
            {series.map((line) => (
              <polyline
                key={line.name}
                fill="none"
                stroke={line.color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={line.values.map((value, index) => `${x(index)},${y(value)}`).join(' ')}
              />
            ))}
            {labels.map((label, index) => (index % 3 === 0 ? (
              <text key={label} x={x(index)} y={HEIGHT - 4} textAnchor="middle" className={styles.text}>
                {label}
              </text>
            ) : null))}
          </svg>
          <p className={styles.legend}>
            {series.map((line) => (
              <span key={line.name} style={{ color: line.color }}>● {line.name}</span>
            ))}
          </p>
        </>
      )}
    </Panel>
  );
}