import { useState } from 'react';
import Input from './Input';
import Button from './Button';
import styles from './SearchForm.module.css';

function SearchForm({ label, name, activeQuery, onSearch, disabled = false }) {
  const [text, setText] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    onSearch(text.trim());
  }

  function handleClear() {
    setText('');
    onSearch('');
  }

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <Input label={label} name={name} value={text} onChange={(e) => setText(e.target.value)} />
      <div className={styles.actions}>
        <Button fullWidth={false} disabled={disabled}>Search</Button>
        {activeQuery && (
          <Button type="button" variant="secondary" fullWidth={false} onClick={handleClear}>
            Clear
          </Button>
        )}
      </div>
    </form>
  );
}

export default SearchForm;