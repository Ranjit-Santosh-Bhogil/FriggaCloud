import { useEffect, useState } from 'react';
import {
  STATUSES,
  STATUS_META,
  formatDate,
  formatRelativeDate,
  getAvatarPalette,
  getBadgeClass,
  getCompanyInitials,
} from '../utils.js';
import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  CopyIcon,
  EditIcon,
  TrashIcon,
} from './Icons.jsx';

export function ApplicationDetailModal({
  application,
  isBusy,
  onClose,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!application) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [application, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [application?._id]);

  if (!application) return null;

  const palette = getAvatarPalette(application.company);
  const progressOrder = ['Applied', 'OA', 'Interview', 'Offer'];
  const currentIdx = progressOrder.indexOf(application.status);
  const isRejected = application.status === 'Rejected';

  const handleCopy = async () => {
    const summary = [
      `${application.company} — ${application.role}`,
      `Platform: ${application.platform || 'Campus'}`,
      `Status: ${application.status}`,
      application.notes ? `Notes: ${application.notes}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      onClick={onClose}
    >
      <div className="modal-panel detail-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="detail-identity">
            <span
              className="company-avatar avatar-lg"
              style={{ backgroundColor: palette.bg, color: palette.fg }}
              aria-hidden="true"
            >
              {getCompanyInitials(application.company)}
            </span>
            <div>
              <h2 id="detail-modal-title" className="modal-title">
                {application.company}
              </h2>
              <p className="detail-role">{application.role}</p>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close details"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="detail-badges">
          <span className={getBadgeClass(application.status)}>
            {application.status}
          </span>
          <span className="platform-chip">{application.platform || 'Campus'}</span>
          <span className="detail-time">
            <ClockIcon size={13} />
            Updated {formatRelativeDate(application.updatedAt)}
          </span>
        </div>

        <div className="detail-section">
          <div className="detail-section-label">Stage Progress (click to update)</div>
          <div className="stage-stepper">
            {STATUSES.map((status) => {
              const stepIdx = progressOrder.indexOf(status);
              const isCurrent = application.status === status;
              const isCompleted =
                !isRejected && stepIdx !== -1 && currentIdx > stepIdx;
              const meta = STATUS_META[status];

              return (
                <button
                  key={status}
                  type="button"
                  className={`stage-step ${isCurrent ? 'is-current' : ''} ${
                    isCompleted ? 'is-completed' : ''
                  } ${status === 'Rejected' ? 'is-rejected-step' : ''}`}
                  style={{ '--step-color': meta.color }}
                  onClick={() => {
                    if (!isCurrent) onStatusChange(application._id, status);
                  }}
                  disabled={isBusy}
                >
                  <span className="step-dot">
                    {isCompleted ? <CheckIcon size={11} /> : null}
                  </span>
                  <span className="step-label">{meta.label}</span>
                </button>
              );
            })}
          </div>
          <p className="stage-hint">
            {STATUS_META[application.status]?.description}
          </p>
        </div>

        <div className="detail-section">
          <div className="detail-section-label">Notes</div>
          <div className="detail-notes-box">
            {application.notes ? (
              <p>{application.notes}</p>
            ) : (
              <p className="muted">
                No notes added yet. Click Edit to add referral details, prep
                topics, or interview dates.
              </p>
            )}
          </div>
        </div>

        <div className="detail-meta-grid">
          <div className="detail-meta-item">
            <span className="meta-label">Created</span>
            <span className="meta-value">{formatDate(application.createdAt)}</span>
          </div>
          <div className="detail-meta-item">
            <span className="meta-label">Last Updated</span>
            <span className="meta-value">{formatDate(application.updatedAt)}</span>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCopy}
          >
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            {copied ? 'Copied' : 'Copy Summary'}
          </button>

          <div className="modal-footer-right">
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                onClose();
                onDelete(application);
              }}
              disabled={isBusy}
            >
              <TrashIcon size={14} />
              Delete
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                onClose();
                onEdit(application);
              }}
              disabled={isBusy}
            >
              <EditIcon size={14} />
              Edit Application
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeleteConfirmModal({ item, isDeleting, onCancel, onConfirm }) {
  useEffect(() => {
    if (!item) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !isDeleting) onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [item, isDeleting, onCancel]);

  if (!item) return null;

  return (
    <div
      className="modal-backdrop"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      aria-describedby="delete-modal-desc"
      onClick={() => {
        if (!isDeleting) onCancel();
      }}
    >
      <div className="modal-panel confirm-panel" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-icon">
          <AlertIcon size={22} />
        </div>
        <h2 id="delete-modal-title" className="modal-title">
          Delete Application?
        </h2>
        <p id="delete-modal-desc" className="confirm-text">
          You are about to permanently remove{' '}
          <strong>{item.company}</strong> — {item.role}. This action cannot be
          undone.
        </p>
        <div className="confirm-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger-solid"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? 'Deleting...' : 'Yes, Delete'}
          </button>
        </div>
      </div>
    </div>
  );
}

const CONFETTI_COLORS = [
  '#4f46e5',
  '#0d9488',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#3b82f6',
  '#8b5cf6',
];

export function OfferConfetti({ triggerKey }) {
  if (!triggerKey) return null;

  const pieces = Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2;
    const distance = 120 + (i % 5) * 42;
    const tx = Math.cos(angle) * distance;
    const ty = Math.sin(angle) * distance - 70;
    const rotate = (i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90);
    const delay = (i % 6) * 28;
    const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    return { i, tx, ty, rotate, delay, color };
  });

  return (
    <div key={triggerKey} className="confetti-layer" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.i}
          className="confetti-piece"
          style={{
            '--tx': `${p.tx}px`,
            '--ty': `${p.ty}px`,
            '--rot': `${p.rotate}deg`,
            '--delay': `${p.delay}ms`,
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
}
