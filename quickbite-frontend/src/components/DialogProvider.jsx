import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import Button from './Button';
import Input from './Input';
import styles from './DialogProvider.module.css';

const DialogContext = createContext(null);

export function DialogProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [text, setText] = useState('');
  const ref = useRef(null);

  const open = useCallback((options) => new Promise((resolve) => {
    setText('');
    setDialog({ ...options, resolve });
  }), []);

  // confirm -> true / false, prompt -> text / null, notify -> resolves when closed
  const confirm = useCallback((options) => open({ kind: 'confirm', ...options }), [open]);
  const prompt = useCallback((options) => open({ kind: 'prompt', ...options }), [open]);
  const notify = useCallback((options) => open({ kind: 'notice', confirmLabel: 'OK', ...options }), [open]);

  useEffect(() => {
    if (dialog && ref.current && !ref.current.open) ref.current.showModal();
  }, [dialog]);

  const isPrompt = dialog?.kind === 'prompt';
  const isNotice = dialog?.kind === 'notice';
  const cancelResult = isPrompt ? null : false;
  const canSubmit = !isPrompt || !dialog.required || text.trim().length > 0;

  function finish(result) {
    dialog.resolve(result);
    ref.current?.close();
    setDialog(null);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (canSubmit) finish(isPrompt ? text.trim() : true);
  }

  return (
    <DialogContext.Provider value={{ confirm, prompt, notify }}>
      {children}
      {dialog && (
        <dialog
          ref={ref}
          className={styles.dialog}
          aria-labelledby="dialog-title"
          onCancel={(e) => { e.preventDefault(); finish(cancelResult); }}
          onClick={(e) => { if (e.target === ref.current) finish(cancelResult); }}
        >
          <form onSubmit={handleSubmit} className={styles.box}>
            <h2 id="dialog-title" className={styles.title}>{dialog.title ?? 'Please confirm'}</h2>
            {dialog.message && <p className={styles.message}>{dialog.message}</p>}

            {isPrompt && (
              <Input
                label={dialog.inputLabel ?? 'Your answer'}
                name="dialog-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={200}
                autoFocus
              />
            )}

            <div className={styles.actions}>
              {!isNotice && (
                <Button type="button" variant="secondary" fullWidth={false} onClick={() => finish(cancelResult)}>
                  {dialog.cancelLabel ?? 'Cancel'}
                </Button>
              )}
              <Button
                variant={dialog.tone === 'danger' ? 'danger' : 'primary'}
                fullWidth={false}
                disabled={!canSubmit}
              >
                {dialog.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </form>
        </dialog>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  return useContext(DialogContext);
}