import styles from './Button.module.css';

const VARIANT_CLASS = { secondary: styles.secondary, danger: styles.danger };

function Button({
  children,
  loading = false,
  loadingText = 'Loading...',
  type = 'submit',
  className = '',
  disabled = false,
  onClick,
  variant = 'primary',
  size = 'md',
  fullWidth = true,
}) {
  const classes = [
    styles.button,
    VARIANT_CLASS[variant],
    fullWidth ? '' : styles.auto,
    size === 'sm' ? styles.sm : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <button type={type} disabled={disabled || loading} onClick={onClick} className={classes}>
      {loading ? loadingText : children}
    </button>
  );
}

export default Button;