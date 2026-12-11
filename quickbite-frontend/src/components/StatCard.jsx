import styles from './StatCard.module.css';

export function StatGrid({ children }) {
  return <div className={styles.grid}>{children}</div>;
}

export default function StatCard({ label, value, hint, tone }) {
  return (
    <div className={`${styles.card} ${tone ? styles[tone] : ''}`}>
      <p className={styles.label}>{label}</p>
      <strong className={styles.value}>{value}</strong>
      {hint && <p className={styles.hint}>{hint}</p>}
    </div>
  );
}