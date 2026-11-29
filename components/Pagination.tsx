import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  itemsPerPage: number;
  totalItems: number;
  label?: string;
}

const Pagination: React.FC<PaginationProps> = ({ 
  currentPage, 
  totalPages, 
  onPageChange, 
  itemsPerPage, 
  totalItems,
  label = "Items"
}) => {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-line pt-4 mt-4">
      <div className="text-xs text-muted font-mono">
        Showing <span className="text-ink font-semibold">{Math.min((currentPage - 1) * itemsPerPage + 1, totalItems)}</span> to <span className="text-ink font-semibold">{Math.min(currentPage * itemsPerPage, totalItems)}</span> of <span className="text-ink font-semibold">{totalItems}</span> {label}
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className="p-2 rounded-lg bg-paper border border-line text-muted hover:text-ink hover:bg-surface disabled:opacity-30 disabled:hover:bg-paper transition-colors"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="flex items-center justify-center px-4 rounded-lg bg-paper border border-line text-xs font-semibold text-muted">
          {currentPage} / {totalPages}
        </span>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
          className="p-2 rounded-lg bg-paper border border-line text-muted hover:text-ink hover:bg-surface disabled:opacity-30 disabled:hover:bg-paper transition-colors"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
