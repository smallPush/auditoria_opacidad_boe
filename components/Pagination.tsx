import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage: number;
  totalItems: number;
  label?: string;
  editorialLabels?: {
    range: (start: number, end: number, total: number) => string;
    previous: string;
    next: string;
  };
}

const Pagination: React.FC<PaginationProps> = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  itemsPerPage, 
  totalItems,
  label = "Items",
  editorialLabels,
}) => {
  if (totalPages <= 1) return null;

  const start = Math.min((currentPage - 1) * itemsPerPage + 1, totalItems);
  const end = Math.min(currentPage * itemsPerPage, totalItems);
  const buttonClass = editorialLabels ? "home-button" : "p-2 rounded-lg bg-paper border border-line text-muted hover:text-ink hover:bg-surface disabled:opacity-30 disabled:hover:bg-paper transition-colors";

  return (
    <div className={editorialLabels ? "home-pagination" : "flex items-center justify-between border-t border-line pt-4 mt-4"}>
      {editorialLabels ? <p role="status">{editorialLabels.range(start, end, totalItems)}</p> : (
        <div className="text-xs text-muted font-mono">
          Showing <span className="text-ink font-bold">{start}</span> to <span className="text-ink font-bold">{end}</span> of <span className="text-ink font-bold">{totalItems}</span> {label}
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label={editorialLabels?.previous ?? "Previous page"}
          className={buttonClass}
        >
          <ChevronLeft size={16} />
        </button>
        <span className={editorialLabels ? "home-page-number" : "flex items-center justify-center px-4 rounded-lg bg-paper border border-line text-xs font-bold text-muted"}>
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label={editorialLabels?.next ?? "Next page"}
          className={buttonClass}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
