import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import api from './api.js';
import BrandLogo from './components/BrandLogo.jsx';
import SummaryDashboard from './components/SummaryDashboard.jsx';
import KanbanBoard from './components/KanbanBoard.jsx';
import {
  ApplicationDetailModal,
  DeleteConfirmModal,
  OfferConfetti,
} from './components/ApplicationModal.jsx';
import {
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  EditIcon,
  KanbanIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  SunIcon,
  TableIcon,
  TrashIcon,
} from './components/Icons.jsx';
import {
  FILTER_OPTIONS,
  PLATFORM_SUGGESTIONS,
  STATUSES,
  STATUS_META,
  exportApplicationsToCsv,
  formatDate,
  formatRelativeDate,
  getAvatarPalette,
  getBadgeClass,
  getCompanyInitials,
} from './utils.js';

const EMPTY_FORM = {
  company: '',
  role: '',
  platform: 'Campus',
  status: 'Applied',
  notes: '',
};

const SORT_OPTIONS = [
  { value: 'updated_desc', label: 'Recently Updated' },
  { value: 'created_desc', label: 'Newest Added' },
  { value: 'company_asc', label: 'Company A–Z' },
  { value: 'stage', label: 'Stage Order' },
];

const STAGE_ORDER = {
  Offer: 0,
  Interview: 1,
  OA: 2,
  Applied: 3,
  Rejected: 4,
};

function getErrorMessage(error, fallback) {
  if (error?.response?.data?.error) {
    return error.response.data.error;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
}

function validateForm(values) {
  const errors = {};
  const company = values.company.trim();
  const role = values.role.trim();
  const platform = values.platform.trim();
  const status = values.status;
  const notes = values.notes.trim();

  if (!company) {
    errors.company = 'Company name is required.';
  } else if (company.length > 120) {
    errors.company = 'Company name must be 120 characters or fewer.';
  }

  if (!role) {
    errors.role = 'Role title is required.';
  } else if (role.length > 120) {
    errors.role = 'Role title must be 120 characters or fewer.';
  }

  if (platform.length > 60) {
    errors.platform = 'Platform must be 60 characters or fewer.';
  }

  if (!STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${STATUSES.join(', ')}.`;
  }

  if (notes.length > 500) {
    errors.notes = 'Notes must be 500 characters or fewer.';
  }

  return errors;
}

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('pt-theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

function getInitialView() {
  try {
    const saved = localStorage.getItem('pt-view');
    if (saved === 'table' || saved === 'board') return saved;
  } catch {
    // ignore storage errors
  }
  return 'table';
}

function Header({ theme, onToggleTheme, onNewApp, onExport, canExport, isFormOpen }) {
  return (
    <header className="app-header">
      <BrandLogo />

      <div className="header-actions">
        <button
          type="button"
          className="btn btn-secondary btn-sm hide-xs"
          onClick={onExport}
          disabled={!canExport}
          title="Export current applications to CSV"
        >
          <DownloadIcon size={15} />
          <span>Export CSV</span>
        </button>

        <button
          type="button"
          className="icon-btn theme-toggle"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
        </button>

        <button
          type="button"
          className="btn btn-primary btn-cta"
          onClick={onNewApp}
          title="Add a new application (Shortcut: N)"
        >
          <PlusIcon size={16} />
          <span>{isFormOpen ? 'New Application' : 'Add Application'}</span>
          <kbd className="kbd-hint">N</kbd>
        </button>
      </div>
    </header>
  );
}

function ToastContainer({ toasts, onDismiss }) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast toast-${toast.type}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          <span className="toast-icon" aria-hidden="true">
            {toast.type === 'offer' ? (
              <SparklesIcon size={16} />
            ) : toast.type === 'error' ? (
              <CloseIcon size={15} />
            ) : (
              <CheckIcon size={15} />
            )}
          </span>
          <span className="toast-message">{toast.message}</span>
          <button
            type="button"
            className="toast-close"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

function ApplicationForm({
  isOpen,
  editingApp,
  defaultStatus,
  onSave,
  onClose,
  isSaving,
  serverError,
  onClearServerError,
}) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const companyRef = useRef(null);

  useEffect(() => {
    if (editingApp) {
      setValues({
        company: editingApp.company || '',
        role: editingApp.role || '',
        platform: editingApp.platform || 'Campus',
        status: STATUSES.includes(editingApp.status)
          ? editingApp.status
          : 'Applied',
        notes: editingApp.notes || '',
      });
    } else {
      setValues({
        ...EMPTY_FORM,
        status: STATUSES.includes(defaultStatus) ? defaultStatus : 'Applied',
      });
    }
    setFieldErrors({});
  }, [editingApp, defaultStatus, isOpen]);

  useEffect(() => {
    if (isOpen) {
      const id = setTimeout(() => companyRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [isOpen, editingApp]);

  if (!isOpen) return null;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (serverError) {
      onClearServerError();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const errors = validateForm(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const payload = {
      company: values.company.trim(),
      role: values.role.trim(),
      platform: values.platform.trim() || 'Campus',
      status: values.status,
      notes: values.notes.trim(),
    };

    const succeeded = await onSave(payload);
    if (succeeded) {
      setValues(EMPTY_FORM);
      setFieldErrors({});
    }
  };

  return (
    <section
      className="card form-card form-card-open"
      aria-labelledby="form-heading"
    >
      <div className="section-heading">
        <div>
          <h2 id="form-heading">
            {editingApp ? 'Edit Application' : 'Add Application'}
          </h2>
          <p className="section-subtitle">
            {editingApp
              ? `Updating ${editingApp.company} — ${editingApp.role}`
              : 'Log a new opportunity and track every stage from day one.'}
          </p>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          disabled={isSaving}
          aria-label="Close form"
          title="Close (Esc)"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {serverError && (
        <div className="inline-error" role="alert">
          {serverError}
        </div>
      )}

      <form className="app-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="company">
              Company <span className="required">*</span>
            </label>
            <input
              ref={companyRef}
              id="company"
              name="company"
              type="text"
              value={values.company}
              onChange={handleChange}
              placeholder="e.g. Acme Systems"
              maxLength={120}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.company)}
              aria-describedby={fieldErrors.company ? 'company-error' : undefined}
            />
            {fieldErrors.company && (
              <span id="company-error" className="field-error">
                {fieldErrors.company}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="role">
              Role <span className="required">*</span>
            </label>
            <input
              id="role"
              name="role"
              type="text"
              value={values.role}
              onChange={handleChange}
              placeholder="e.g. Software Engineer Intern"
              maxLength={120}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.role)}
              aria-describedby={fieldErrors.role ? 'role-error' : undefined}
            />
            {fieldErrors.role && (
              <span id="role-error" className="field-error">
                {fieldErrors.role}
              </span>
            )}
          </div>

          <div className="form-field form-field-full">
            <label htmlFor="platform">Platform</label>
            <div className="platform-picker">
              <input
                id="platform"
                name="platform"
                type="text"
                value={values.platform}
                onChange={handleChange}
                placeholder="Campus"
                maxLength={60}
                disabled={isSaving}
                aria-invalid={Boolean(fieldErrors.platform)}
                aria-describedby={fieldErrors.platform ? 'platform-error' : undefined}
              />
              <div className="suggestion-chips" aria-label="Quick platform options">
                {PLATFORM_SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={`suggestion-chip ${
                      values.platform.trim().toLowerCase() === item.toLowerCase()
                        ? 'is-active'
                        : ''
                    }`}
                    onClick={() => {
                      setValues((prev) => ({ ...prev, platform: item }));
                      if (fieldErrors.platform) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next.platform;
                          return next;
                        });
                      }
                    }}
                    disabled={isSaving}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            {fieldErrors.platform && (
              <span id="platform-error" className="field-error">
                {fieldErrors.platform}
              </span>
            )}
          </div>

          <div className="form-field form-field-full">
            <span className="field-group-label" id="status-group-label">
              Stage
            </span>
            <div
              className="status-picker"
              role="radiogroup"
              aria-labelledby="status-group-label"
            >
              {STATUSES.map((statusOption) => {
                const isSelected = values.status === statusOption;
                const meta = STATUS_META[statusOption];
                return (
                  <button
                    key={statusOption}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    className={`status-pick-pill ${isSelected ? 'is-selected' : ''}`}
                    style={{ '--pill-color': meta.color }}
                    onClick={() =>
                      setValues((prev) => ({ ...prev, status: statusOption }))
                    }
                    disabled={isSaving}
                  >
                    <span className="pick-dot" />
                    <span>{statusOption}</span>
                  </button>
                );
              })}
            </div>
            {fieldErrors.status && (
              <span className="field-error">{fieldErrors.status}</span>
            )}
          </div>

          <div className="form-field form-field-full">
            <div className="label-row">
              <label htmlFor="notes">Notes</label>
              <span className="char-count">{values.notes.length}/500</span>
            </div>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              value={values.notes}
              onChange={handleChange}
              placeholder="Referral contact, assessment deadline, interview topics, CTC..."
              maxLength={500}
              disabled={isSaving}
              aria-invalid={Boolean(fieldErrors.notes)}
              aria-describedby={fieldErrors.notes ? 'notes-error' : undefined}
            />
            {fieldErrors.notes && (
              <span id="notes-error" className="field-error">
                {fieldErrors.notes}
              </span>
            )}
          </div>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSaving}
          >
            {isSaving
              ? 'Saving...'
              : editingApp
                ? 'Save Changes'
                : 'Add Application'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isSaving}
          >
            {editingApp ? 'Cancel Edit' : 'Cancel'}
          </button>
        </div>
      </form>
    </section>
  );
}

function SearchAndFilters({
  searchInputRef,
  searchInput,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  statusCounts,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  hasActiveFilters,
  onClearFilters,
  disabled,
}) {
  return (
    <div className="toolbar">
      <div className="toolbar-top">
        <div className="search-wrapper">
          <span className="search-icon" aria-hidden="true">
            <SearchIcon size={16} />
          </span>
          <label htmlFor="search-applications" className="sr-only">
            Search by company or role
          </label>
          <input
            ref={searchInputRef}
            id="search-applications"
            type="search"
            className="search-input"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search company or role (e.g. C++, Intern)..."
            disabled={disabled}
          />
          {!searchInput ? (
            <kbd className="search-kbd" aria-hidden="true">
              /
            </kbd>
          ) : (
            <button
              type="button"
              className="search-clear"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              disabled={disabled}
            >
              Clear
            </button>
          )}
        </div>

        <div className="toolbar-controls">
          <label htmlFor="sort-select" className="sr-only">
            Sort applications
          </label>
          <select
            id="sort-select"
            className="sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            disabled={disabled}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`view-btn ${viewMode === 'table' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('table')}
              aria-pressed={viewMode === 'table'}
              title="Table view"
            >
              <TableIcon size={15} />
              <span>Table</span>
            </button>
            <button
              type="button"
              className={`view-btn ${viewMode === 'board' ? 'is-active' : ''}`}
              onClick={() => onViewModeChange('board')}
              aria-pressed={viewMode === 'board'}
              title="Kanban board view"
            >
              <KanbanIcon size={15} />
              <span>Board</span>
            </button>
          </div>
        </div>
      </div>

      <div className="toolbar-bottom">
        <div
          className="filter-pills"
          role="group"
          aria-label="Filter applications by status"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = statusFilter === option;
            const count = statusCounts[option] ?? 0;
            return (
              <button
                key={option}
                type="button"
                className={`filter-pill ${isActive ? 'active' : ''}`}
                aria-pressed={isActive}
                onClick={() => onStatusFilterChange(option)}
                disabled={disabled}
              >
                <span>{option}</span>
                <span className="pill-count">{count}</span>
              </button>
            );
          })}
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            className="reset-link"
            onClick={onClearFilters}
            disabled={disabled}
          >
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="skeleton-list" role="status" aria-label="Loading applications">
      {[1, 2, 3, 4].map((row) => (
        <div key={row} className="skeleton-row">
          <div className="skeleton-avatar shimmer" />
          <div className="skeleton-lines">
            <div className="skeleton-line wide shimmer" />
            <div className="skeleton-line narrow shimmer" />
          </div>
          <div className="skeleton-pill shimmer" />
        </div>
      ))}
    </div>
  );
}

function ApplicationTable({
  applications,
  totalCount,
  loading,
  isSaving,
  busyId,
  editingId,
  onInlineStatusChange,
  onOpenDetail,
  onEdit,
  onDelete,
  onClearFilters,
  onNewApp,
  hasActiveFilters,
}) {
  if (loading && totalCount === 0 && applications.length === 0) {
    return <LoadingSkeleton />;
  }

  if (totalCount === 0) {
    return (
      <div className="state-box">
        <div className="state-icon" aria-hidden="true">
          <SparklesIcon size={24} />
        </div>
        <p className="state-title">Your career pipeline starts here</p>
        <p className="state-text">
          Log your first job or internship application to unlock stage tracking,
          insights, and the drag-and-drop board.
        </p>
        <button type="button" className="btn btn-primary" onClick={onNewApp}>
          <PlusIcon size={16} />
          Add First Application
        </button>
      </div>
    );
  }

  if (!loading && applications.length === 0) {
    return (
      <div className="state-box">
        <p className="state-title">No matching results</p>
        <p className="state-text">
          Try a different search keyword or clear your active status filter.
        </p>
        {hasActiveFilters && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClearFilters}
          >
            Reset Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`table-container ${loading ? 'is-refreshing' : ''}`}>
      <table className="applications-table">
        <thead>
          <tr>
            <th>Company &amp; Role</th>
            <th>Platform</th>
            <th>Status</th>
            <th>Notes</th>
            <th>Last Updated</th>
            <th className="th-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((item) => {
            const isRowBusy = busyId === item._id;
            const isEditingRow = editingId === item._id;
            const palette = getAvatarPalette(item.company);

            return (
              <tr
                key={item._id}
                className={`app-row ${isEditingRow ? 'row-editing' : ''}`}
                onClick={() => onOpenDetail(item)}
              >
                <td data-label="Company & Role">
                  <div className="company-chip">
                    <span
                      className="company-avatar"
                      style={{ backgroundColor: palette.bg, color: palette.fg }}
                      aria-hidden="true"
                    >
                      {getCompanyInitials(item.company)}
                    </span>
                    <div>
                      <div className="company-name">{item.company}</div>
                      <div className="role-title">{item.role}</div>
                    </div>
                  </div>
                </td>
                <td data-label="Platform">
                  <span className="platform-chip">{item.platform || 'Campus'}</span>
                </td>
                <td
                  data-label="Status"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="status-cell">
                    <span className={getBadgeClass(item.status)}>
                      {item.status}
                    </span>
                    <label
                      htmlFor={`status-${item._id}`}
                      className="sr-only"
                    >
                      Change status for {item.company} {item.role}
                    </label>
                    <select
                      id={`status-${item._id}`}
                      className="inline-status-select"
                      value={item.status}
                      onChange={(e) =>
                        onInlineStatusChange(item._id, e.target.value)
                      }
                      disabled={isRowBusy || isSaving}
                    >
                      {STATUSES.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>
                <td data-label="Notes">
                  <p className="notes-text">
                    {item.notes ? item.notes : <span className="muted">—</span>}
                  </p>
                </td>
                <td data-label="Last Updated">
                  <span
                    className="date-text"
                    title={formatDate(item.updatedAt)}
                  >
                    {formatRelativeDate(item.updatedAt)}
                  </span>
                </td>
                <td
                  data-label="Actions"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="row-actions">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onEdit(item)}
                      disabled={isRowBusy || isSaving}
                      title="Edit application"
                      aria-label={`Edit ${item.company} ${item.role}`}
                    >
                      <EditIcon size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => onDelete(item)}
                      disabled={isRowBusy || isSaving}
                      title="Delete application"
                      aria-label={`Delete ${item.company} ${item.role}`}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [viewMode, setViewMode] = useState(getInitialView);
  const [sortBy, setSortBy] = useState('updated_desc');

  const [allApplications, setAllApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [listLoading, setListLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formDefaultStatus, setFormDefaultStatus] = useState('Applied');
  const [editingApp, setEditingApp] = useState(null);
  const [detailApp, setDetailApp] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [formServerError, setFormServerError] = useState('');
  const [toasts, setToasts] = useState([]);
  const [confettiKey, setConfettiKey] = useState(0);

  const filteredAbortRef = useRef(null);
  const allAbortRef = useRef(null);
  const hasLoadedOnceRef = useRef(false);
  const searchInputRef = useRef(null);
  const toastSeqRef = useRef(1);

  const pushToast = useCallback((message, type = 'success') => {
    const id = toastSeqRef.current;
    toastSeqRef.current += 1;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

    const duration = type === 'error' ? 5500 : 3600;
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('pt-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Persist view mode
  useEffect(() => {
    try {
      localStorage.setItem('pt-view', viewMode);
    } catch {
      // ignore storage errors
    }
  }, [viewMode]);

  // Debounce search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Global keyboard shortcuts: N (new), / (search), Escape (close form)
  useEffect(() => {
    const handleKeyDown = (event) => {
      const target = event.target;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      if (event.key === 'Escape' && isFormOpen && !detailApp && !deleteTarget) {
        setIsFormOpen(false);
        setEditingApp(null);
        setFormServerError('');
        return;
      }

      if (isTyping || event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key.toLowerCase() === 'n' && !detailApp && !deleteTarget) {
        event.preventDefault();
        setEditingApp(null);
        setFormDefaultStatus(statusFilter !== 'All' ? statusFilter : 'Applied');
        setFormServerError('');
        setIsFormOpen(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFormOpen, detailApp, deleteTarget, statusFilter]);

  const fetchAllApplications = useCallback(async () => {
    if (allAbortRef.current) {
      allAbortRef.current.abort();
    }
    const controller = new AbortController();
    allAbortRef.current = controller;

    try {
      const response = await api.get('/applications', {
        signal: controller.signal,
      });
      setAllApplications(response.data);
      return response.data;
    } catch (error) {
      if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
        return null;
      }
      pushToast(
        getErrorMessage(error, 'Failed to load application summary.'),
        'error'
      );
      return null;
    }
  }, [pushToast]);

  const fetchFilteredApplications = useCallback(
    async (query, status) => {
      if (filteredAbortRef.current) {
        filteredAbortRef.current.abort();
      }
      const controller = new AbortController();
      filteredAbortRef.current = controller;

      setListLoading(true);

      const params = {};
      if (status !== 'All') {
        params.status = status;
      }
      if (query) {
        params.q = query;
      }

      try {
        const response = await api.get('/applications', {
          params,
          signal: controller.signal,
        });
        setFilteredApplications(response.data);
        if (!hasLoadedOnceRef.current && status === 'All' && !query) {
          setAllApplications(response.data);
        }
        hasLoadedOnceRef.current = true;
      } catch (error) {
        if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
          return;
        }
        pushToast(
          getErrorMessage(error, 'Failed to load applications.'),
          'error'
        );
      } finally {
        if (filteredAbortRef.current === controller) {
          setListLoading(false);
        }
      }
    },
    [pushToast]
  );

  // Load filtered applications whenever debounced search or status filter changes
  useEffect(() => {
    fetchFilteredApplications(debouncedQuery, statusFilter);

    return () => {
      if (filteredAbortRef.current) {
        filteredAbortRef.current.abort();
      }
    };
  }, [debouncedQuery, statusFilter, fetchFilteredApplications]);

  // Cleanup unfiltered request on unmount
  useEffect(() => {
    return () => {
      if (allAbortRef.current) {
        allAbortRef.current.abort();
      }
    };
  }, []);

  const refreshData = useCallback(async () => {
    await Promise.all([
      fetchAllApplications(),
      fetchFilteredApplications(debouncedQuery, statusFilter),
    ]);
  }, [
    fetchAllApplications,
    fetchFilteredApplications,
    debouncedQuery,
    statusFilter,
  ]);

  // Keep detail modal in sync when records refresh
  useEffect(() => {
    if (!detailApp) return;
    const latest = allApplications.find((a) => a._id === detailApp._id);
    if (latest) {
      setDetailApp(latest);
    }
  }, [allApplications, detailApp]);

  const statusCounts = useMemo(() => {
    const counts = { All: allApplications.length };
    for (const status of STATUSES) {
      counts[status] = 0;
    }
    for (const item of allApplications) {
      if (Object.prototype.hasOwnProperty.call(counts, item.status)) {
        counts[item.status] += 1;
      }
    }
    return counts;
  }, [allApplications]);

  const displayedApplications = useMemo(() => {
    const copy = [...filteredApplications];
    switch (sortBy) {
      case 'created_desc':
        copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'company_asc':
        copy.sort((a, b) => (a.company || '').localeCompare(b.company || ''));
        break;
      case 'stage':
        copy.sort(
          (a, b) => (STAGE_ORDER[a.status] ?? 99) - (STAGE_ORDER[b.status] ?? 99)
        );
        break;
      case 'updated_desc':
      default:
        copy.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        break;
    }
    return copy;
  }, [filteredApplications, sortBy]);

  const handleSave = async (payload) => {
    setIsSaving(true);
    setFormServerError('');

    try {
      const movedToOffer =
        payload.status === 'Offer' && editingApp?.status !== 'Offer';

      if (editingApp) {
        await api.patch(`/applications/${editingApp._id}`, payload);
        setEditingApp(null);
        setIsFormOpen(false);
        pushToast(
          movedToOffer
            ? `Congrats! Offer logged for ${payload.company}!`
            : 'Application updated successfully.',
          movedToOffer ? 'offer' : 'success'
        );
      } else {
        await api.post('/applications', payload);
        setIsFormOpen(false);
        pushToast(
          movedToOffer
            ? `Congrats! Offer added for ${payload.company}!`
            : 'Application added successfully.',
          movedToOffer ? 'offer' : 'success'
        );
      }

      if (movedToOffer) {
        setConfettiKey((k) => k + 1);
      }

      await refreshData();
      return true;
    } catch (error) {
      const message = getErrorMessage(
        error,
        editingApp
          ? 'Failed to update application.'
          : 'Failed to add application.'
      );
      setFormServerError(message);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (id, nextStatus) => {
    const previousAll = allApplications;
    const previousFiltered = filteredApplications;
    const target = allApplications.find((item) => item._id === id);

    // Optimistic update for snappy table & drag-and-drop feel
    const optimisticPatch = (list) =>
      list.map((item) =>
        item._id === id
          ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
          : item
      );

    setBusyId(id);
    setAllApplications(optimisticPatch);
    setFilteredApplications((prev) => {
      const updated = optimisticPatch(prev);
      if (statusFilter !== 'All' && nextStatus !== statusFilter) {
        return updated.filter((item) => item._id !== id);
      }
      return updated;
    });

    try {
      await api.patch(`/applications/${id}`, { status: nextStatus });

      const celebrated = nextStatus === 'Offer' && target?.status !== 'Offer';
      if (celebrated) {
        setConfettiKey((k) => k + 1);
      }

      pushToast(
        celebrated
          ? `Woohoo! ${target?.company || 'Application'} moved to Offer!`
          : `Moved to ${nextStatus}.`,
        celebrated ? 'offer' : 'success'
      );
      await refreshData();
    } catch (error) {
      // Roll back on failure
      setAllApplications(previousAll);
      setFilteredApplications(previousFiltered);
      pushToast(
        getErrorMessage(error, 'Failed to update application status.'),
        'error'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const item = deleteTarget;
    setBusyId(item._id);

    try {
      await api.delete(`/applications/${item._id}`);
      if (editingApp?._id === item._id) {
        setEditingApp(null);
        setIsFormOpen(false);
        setFormServerError('');
      }
      if (detailApp?._id === item._id) {
        setDetailApp(null);
      }
      setDeleteTarget(null);
      pushToast(`Deleted ${item.company} — ${item.role}.`);
      await refreshData();
    } catch (error) {
      pushToast(
        getErrorMessage(error, 'Failed to delete application.'),
        'error'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenNewForm = (stage = 'Applied') => {
    setEditingApp(null);
    setFormDefaultStatus(stage);
    setFormServerError('');
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEdit = (item) => {
    setEditingApp(item);
    setFormServerError('');
    setIsFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingApp(null);
    setFormServerError('');
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setStatusFilter('All');
  };

  const handleExport = () => {
    if (allApplications.length === 0) return;
    if (displayedApplications.length === 0) {
      pushToast('No matching applications to export. Clear filters first.', 'error');
      return;
    }
    exportApplicationsToCsv(displayedApplications);
    pushToast(
      `Exported ${displayedApplications.length} record${displayedApplications.length === 1 ? '' : 's'} to CSV.`
    );
  };

  const hasActiveFilters = Boolean(searchInput.trim()) || statusFilter !== 'All';

  return (
    <div className="page-shell">
      <OfferConfetti triggerKey={confettiKey} />

      <div className="container">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onNewApp={() =>
            handleOpenNewForm(statusFilter !== 'All' ? statusFilter : 'Applied')
          }
          onExport={handleExport}
          canExport={allApplications.length > 0}
          isFormOpen={isFormOpen}
        />

        <SummaryDashboard
          applications={allApplications}
          activeStatus={statusFilter}
          onSelectStatus={setStatusFilter}
        />

        <ApplicationForm
          isOpen={isFormOpen}
          editingApp={editingApp}
          defaultStatus={formDefaultStatus}
          onSave={handleSave}
          onClose={handleCloseForm}
          isSaving={isSaving}
          serverError={formServerError}
          onClearServerError={() => setFormServerError('')}
        />

        <section className="card list-card" aria-labelledby="list-heading">
          <div className="section-heading">
            <div>
              <h2 id="list-heading">Applications</h2>
              <p className="section-subtitle">
                Showing {displayedApplications.length} of{' '}
                {allApplications.length} record
                {allApplications.length === 1 ? '' : 's'}
                {statusFilter !== 'All' ? ` in ${statusFilter}` : ''}
                {listLoading && hasLoadedOnceRef.current ? ' · Syncing...' : ''}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm show-xs-inline"
              onClick={handleExport}
              disabled={allApplications.length === 0}
            >
              <DownloadIcon size={14} />
              CSV
            </button>
          </div>

          <SearchAndFilters
            searchInputRef={searchInputRef}
            searchInput={searchInput}
            onSearchChange={setSearchInput}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            statusCounts={statusCounts}
            sortBy={sortBy}
            onSortChange={setSortBy}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={handleClearFilters}
            disabled={isSaving}
          />

          {viewMode === 'board' && allApplications.length > 0 ? (
            <KanbanBoard
              applications={displayedApplications}
              busyId={busyId}
              isSaving={isSaving}
              onStatusDrop={handleStatusChange}
              onOpenDetail={setDetailApp}
              onEdit={handleEdit}
              onDelete={setDeleteTarget}
              onQuickAddInStage={handleOpenNewForm}
            />
          ) : (
            <ApplicationTable
              applications={displayedApplications}
              totalCount={allApplications.length}
              loading={listLoading}
              isSaving={isSaving}
              busyId={busyId}
              editingId={editingApp?._id || null}
              onInlineStatusChange={handleStatusChange}
              onOpenDetail={setDetailApp}
              onEdit={handleEdit}
              onDelete={setDeleteTarget}
              onClearFilters={handleClearFilters}
              onNewApp={() => handleOpenNewForm('Applied')}
              hasActiveFilters={hasActiveFilters}
            />
          )}
        </section>
      </div>

      <ApplicationDetailModal
        application={detailApp}
        isBusy={detailApp ? busyId === detailApp._id || isSaving : false}
        onClose={() => setDetailApp(null)}
        onStatusChange={handleStatusChange}
        onEdit={handleEdit}
        onDelete={setDeleteTarget}
      />

      <DeleteConfirmModal
        item={deleteTarget}
        isDeleting={deleteTarget ? busyId === deleteTarget._id : false}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
