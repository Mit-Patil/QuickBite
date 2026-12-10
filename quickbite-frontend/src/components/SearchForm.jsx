import { useState } from 'react';
import Input from './Input';
import Button from './Button';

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
    <form onSubmit={handleSubmit}>
      <Input label={label} name={name} value={text} onChange={(e) => setText(e.target.value)} />
      <Button disabled={disabled}>Search</Button>
      {activeQuery && <Button type="button" onClick={handleClear}>Clear</Button>}
    </form>
  );
}

export default SearchForm;