import styles from './Button.module.css';

function Button({
  children,
  loading = false,
  loadingText = 'Loading...',
  type = 'submit',
  className = '',
  disabled = false,
  onClick,
  variant = 'primary',
  fullWidth = true,
}) {
  const classes = [
    styles.button,
    variant === 'secondary' ? styles.secondary : '',
    fullWidth ? '' : styles.auto,
    className,
  ].filter(Boolean).join(' ');

  return (
    <button type={type} disabled={disabled || loading} onClick={onClick} className={classes}>
      {loading ? loadingText : children}
    </button>
  );
}

export default Button;