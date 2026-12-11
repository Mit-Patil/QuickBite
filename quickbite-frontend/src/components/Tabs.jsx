import styles from './Tabs.module.css';

function Tabs({ tabs, active, onChange, ariaLabel }) {
  return (
    <div role="tablist" aria-label={ariaLabel} className={styles.tabs}>
      {tabs.map((tab) => (
        <button
          key={tab.key || 'ALL'}
          type="button"
          role="tab"
          aria-selected={tab.key === active}
          disabled={tab.key === active}
          onClick={() => onChange(tab.key)}
          className={styles.tab}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export default Tabs;