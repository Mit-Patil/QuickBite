import Button from "./Button";

function Pagination({ page, totalPages, onPageChange, disabled = false }) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Pagination">
    <Button type="button" onClick={() => onPageChange(page - 1)} disabled={disabled || page <= 0}>Previous</Button>
    <span> Page {page + 1} of {totalPages} </span>
    <Button type="button" onClick={() => onPageChange(page + 1)} disabled={disabled || page >= totalPages - 1}>Next</Button>
    </nav>
  );
}

export default Pagination;