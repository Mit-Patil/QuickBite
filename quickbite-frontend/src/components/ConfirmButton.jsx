import { useState } from 'react';
import { useDialog } from './DialogProvider';
import Button from './Button';
import ErrorMessage from './ErrorMessage';

export default function ConfirmButton({
  label, loadingText = 'Working...', title = 'Are you sure?', confirmText, confirmLabel,
  action, onDone, danger = false, size = 'sm', fullWidth = false,
}) {
  const { confirm } = useDialog();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleClick() {
    const ok = await confirm({
      title,
      message: confirmText,
      confirmLabel: confirmLabel ?? label,
      tone: danger ? 'danger' : 'default',
    });
    if (!ok) return;

    setError('');
    setBusy(true);
    try {
      await action();
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button type="button" variant={danger ? 'danger' : 'secondary'} size={size} fullWidth={fullWidth}
        loading={busy} loadingText={loadingText} onClick={handleClick}>
        {label}
      </Button>
      <ErrorMessage message={error} />
    </>
  );
}