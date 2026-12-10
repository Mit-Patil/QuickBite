function Tabs({ tabs, active, onChange, ariaLabel }) {
  return (
    <div role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => (
        <button
          key={tab.key || 'ALL'}
          type="button"
          role="tab"
          aria-selected={tab.key === active}
          disabled={tab.key === active}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export default Tabs;