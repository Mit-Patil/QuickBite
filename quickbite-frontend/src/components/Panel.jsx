import styles from './Panel.module.css';

export default function Panel({ title, children }) {
  return (
    <section className={styles.panel}>
      {title && <h3 className={styles.title}>{title}</h3>}
      {children}
    </section>
  );
}