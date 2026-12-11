import Button from './Button';
import styles from './Pagination.module.css';

function Pagination({ page, totalPages, onPageChange, disabled = false }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination" className={styles.pagination}>
      <Button type="button" variant="secondary" fullWidth={false}
        onClick={() => onPageChange(page - 1)} disabled={disabled || page <= 0}>
        Previous
      </Button>
      <span className={styles.status}>Page {page + 1} of {totalPages}</span>
      <Button type="button" variant="secondary" fullWidth={false}
        onClick={() => onPageChange(page + 1)} disabled={disabled || page >= totalPages - 1}>
        Next
      </Button>
    </nav>
  );
}

export default Pagination;