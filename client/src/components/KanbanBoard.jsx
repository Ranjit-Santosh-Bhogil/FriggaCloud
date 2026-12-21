import { useState } from 'react';
import {
  STATUSES,
  STATUS_META,
  formatRelativeDate,
  getAvatarPalette,
  getCompanyInitials,
} from '../utils.js';
import { EditIcon, GripIcon, PlusIcon, TrashIcon } from './Icons.jsx';

export default function KanbanBoard({
  applications,
  busyId,
  isSaving,
  onStatusDrop,
  onOpenDetail,
  onEdit,
  onDelete,
  onQuickAddInStage,
}) {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverStage, setDragOverStage] = useState(null);

  const grouped = STATUSES.reduce((acc, status) => {
    acc[status] = [];
    return acc;
  }, {});

  for (const item of applications) {
    if (grouped[item.status]) {
      grouped[item.status].push(item);
    } else {
      grouped.Applied.push(item);
    }
  }

  const handleDragStart = (event, item) => {
    setDraggingId(item._id);
    event.dataTransfer.setData('text/plain', item._id);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverStage(null);
  };

  const handleDragOver = (event, stage) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (dragOverStage !== stage) {
      setDragOverStage(stage);
    }
  };

  const handleDragLeave = (event, stage) => {
    if (!event.currentTarget.contains(event.relatedTarget) && dragOverStage === stage) {
      setDragOverStage(null);
    }
  };

  const handleDrop = (event, stage) => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverStage(null);

    if (!id) return;
    const item = applications.find((entry) => entry._id === id);
    if (!item || item.status === stage) return;
    onStatusDrop(id, stage);
  };

  return (
    <div className="kanban-wrapper">
      <p className="kanban-hint">
        Drag and drop cards between columns to update their stage instantly.
      </p>
      <div className="kanban-board" role="region" aria-label="Application pipeline board">
        {STATUSES.map((stage) => {
          const items = grouped[stage];
          const isOver = dragOverStage === stage;
          const meta = STATUS_META[stage];

          return (
            <div
              key={stage}
              className={`kanban-column col-${stage.toLowerCase()} ${
                isOver ? 'is-drag-over' : ''
              }`}
              onDragOver={(e) => handleDragOver(e, stage)}
              onDragLeave={(e) => handleDragLeave(e, stage)}
              onDrop={(e) => handleDrop(e, stage)}
            >
              <div className="kanban-col-header">
                <div className="kanban-col-title">
                  <span
                    className="kanban-col-dot"
                    style={{ backgroundColor: meta.color }}
                  />
                  <h3>{meta.label}</h3>
                  <span className="kanban-count">{items.length}</span>
                </div>
                <button
                  type="button"
                  className="icon-btn icon-btn-xs"
                  onClick={() => onQuickAddInStage(stage)}
                  title={`Add application in ${stage}`}
                  aria-label={`Add application in ${stage}`}
                  disabled={isSaving}
                >
                  <PlusIcon size={14} />
                </button>
              </div>

              <div className="kanban-col-body">
                {items.length === 0 ? (
                  <div className="kanban-empty">
                    {isOver ? 'Drop card here' : 'No records'}
                  </div>
                ) : (
                  items.map((item) => {
                    const palette = getAvatarPalette(item.company);
                    const isBusy = busyId === item._id;
                    const isDragging = draggingId === item._id;

                    return (
                      <article
                        key={item._id}
                        draggable={!isBusy && !isSaving}
                        onDragStart={(e) => handleDragStart(e, item)}
                        onDragEnd={handleDragEnd}
                        className={`kanban-card ${isDragging ? 'is-dragging' : ''} ${
                          isBusy ? 'is-busy' : ''
                        }`}
                        onClick={() => onOpenDetail(item)}
                      >
                        <div className="kanban-card-top">
                          <div className="company-chip">
                            <span
                              className="company-avatar avatar-sm"
                              style={{ backgroundColor: palette.bg, color: palette.fg }}
                              aria-hidden="true"
                            >
                              {getCompanyInitials(item.company)}
                            </span>
                            <div className="kanban-card-titles">
                              <div className="kanban-company">{item.company}</div>
                              <div className="kanban-role">{item.role}</div>
                            </div>
                          </div>
                          <span className="drag-handle" aria-hidden="true" title="Drag to move">
                            <GripIcon size={14} />
                          </span>
                        </div>

                        {item.notes && (
                          <p className="kanban-notes">{item.notes}</p>
                        )}

                        <div className="kanban-card-footer">
                          <div className="kanban-meta">
                            <span className="platform-chip">
                              {item.platform || 'Campus'}
                            </span>
                            <span className="kanban-time">
                              {formatRelativeDate(item.updatedAt)}
                            </span>
                          </div>
                          <div
                            className="kanban-actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="icon-btn icon-btn-xs"
                              onClick={() => onEdit(item)}
                              aria-label={`Edit ${item.company}`}
                              title="Edit"
                              disabled={isBusy || isSaving}
                            >
                              <EditIcon size={13} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-xs icon-btn-danger"
                              onClick={() => onDelete(item)}
                              aria-label={`Delete ${item.company}`}
                              title="Delete"
                              disabled={isBusy || isSaving}
                            >
                              <TrashIcon size={13} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
