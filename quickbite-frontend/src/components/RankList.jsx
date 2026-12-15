import styles from './RankList.module.css';

export default function RankList({ items, empty = 'Nothing to show yet.' }) {
  if (items.length === 0) return <p className={styles.empty}>{empty}</p>;

  return (
    <ol className={styles.rank}>
      {items.map((item, index) => (
        <li key={`${item.name}-${index}`}>
          <span className={styles.name}>{item.name}</span>
          <span className={styles.value}>{item.value}</span>
        </li>
      ))}
    </ol>
  );
}