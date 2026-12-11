import Panel from './Panel';
import styles from './BarChart.module.css';

export default function BarChart({ title, items, height = 160, labelEvery = 1 }) {
  const max = Math.max(1, ...items.map((item) => item.value));
  const isEmpty = items.every((item) => item.value === 0);

  return (
    <Panel title={title}>
      {isEmpty ? (
        <p className={styles.empty}>No data for this month yet.</p>
      ) : (
        <>
          <div className={styles.bars} style={{ height }}>
            {items.map((item) => (
              <div
                key={item.label}
                className={styles.bar}
                title={`${item.label}: ${item.value}`}
                style={{ height: `${(item.value / max) * 100}%`, minHeight: item.value > 0 ? 2 : 0 }}
              />
            ))}
          </div>
          <div className={styles.labels}>
            {items.map((item, index) => (
              <span key={item.label} className={styles.label}>
                {index % labelEvery === 0 ? item.label : ''}
              </span>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}