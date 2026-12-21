import { useMemo } from 'react';
import { STATUSES, STATUS_META } from '../utils.js';

export default function SummaryDashboard({
  applications,
  activeStatus,
  onSelectStatus,
}) {
  const { counts, stats, activePipeline, interviewRate, offerRate } = useMemo(() => {
    const map = {
      Total: applications.length,
      Applied: 0,
      OA: 0,
      Interview: 0,
      Offer: 0,
      Rejected: 0,
    };

    for (const item of applications) {
      if (Object.prototype.hasOwnProperty.call(map, item.status)) {
        map[item.status] += 1;
      }
    }

    const total = map.Total;
    const pct = (value) => (total > 0 ? Math.round((value / total) * 100) : 0);

    const list = [
      { key: 'All', label: 'Total', value: map.Total, share: 100, tone: 'total', hint: 'All applications' },
      { key: 'Applied', label: 'Applied', value: map.Applied, share: pct(map.Applied), tone: 'applied', hint: 'Filter applied' },
      { key: 'OA', label: 'OA', value: map.OA, share: pct(map.OA), tone: 'oa', hint: 'Filter tests' },
      { key: 'Interview', label: 'Interview', value: map.Interview, share: pct(map.Interview), tone: 'interview', hint: 'Filter interviews' },
      { key: 'Offer', label: 'Offer', value: map.Offer, share: pct(map.Offer), tone: 'offer', hint: 'Filter offers' },
      { key: 'Rejected', label: 'Rejected', value: map.Rejected, share: pct(map.Rejected), tone: 'rejected', hint: 'Filter rejected' },
    ];

    const reachedInterviewOrOffer = map.Interview + map.Offer;
    return {
      counts: map,
      stats: list,
      activePipeline: map.Applied + map.OA + map.Interview,
      interviewRate: total > 0 ? Math.round((reachedInterviewOrOffer / total) * 100) : 0,
      offerRate: total > 0 ? Math.round((map.Offer / total) * 100) : 0,
    };
  }, [applications]);

  return (
    <section className="dashboard-overview" aria-label="Application summary">
      <div className="summary-grid">
        {stats.map((stat) => {
          const isActive = activeStatus === stat.key;
          return (
            <button
              key={stat.key}
              type="button"
              className={`summary-card summary-${stat.tone} ${isActive ? 'is-active' : ''}`}
              onClick={() =>
                onSelectStatus(
                  stat.key === 'All' || isActive ? 'All' : stat.key
                )
              }
              aria-pressed={isActive}
              title={
                stat.key === 'All'
                  ? 'Show all applications'
                  : isActive
                    ? `Clear ${stat.label} filter`
                    : `Show only ${stat.label} applications`
              }
            >
              <div className="summary-top">
                <span className="summary-label">{stat.label}</span>
                {stat.key !== 'All' && (
                  <span className="summary-pct">{stat.share}%</span>
                )}
              </div>
              <strong className="summary-value">{stat.value}</strong>
              <div className="summary-bar" aria-hidden="true">
                <div
                  className="summary-bar-fill"
                  style={{ width: `${stat.value === 0 ? 0 : Math.max(stat.share, 4)}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="pipeline-strip">
        <div className="pipeline-copy">
          <span className="pipeline-title">Pipeline Distribution</span>
          <div className="pipeline-metrics">
            <span>
              <strong>{activePipeline}</strong> active
            </span>
            <span className="metric-sep">·</span>
            <span>
              <strong>{interviewRate}%</strong> interview+ rate
            </span>
            <span className="metric-sep">·</span>
            <span>
              <strong>{offerRate}%</strong> offer rate
            </span>
          </div>
        </div>

        <div
          className="pipeline-bar"
          role="group"
          aria-label="Filter by pipeline stage"
        >
          {counts.Total === 0 ? (
            <div className="pipeline-empty">
              Add applications to visualize your placement funnel
            </div>
          ) : (
            STATUSES.map((status) => {
              const count = counts[status];
              if (count === 0) return null;
              const widthPct = (count / counts.Total) * 100;
              const isSelected = activeStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  className={`pipeline-segment seg-${status.toLowerCase()} ${
                    isSelected ? 'is-selected' : ''
                  }`}
                  style={{ width: `${widthPct}%` }}
                  onClick={() => onSelectStatus(isSelected ? 'All' : status)}
                  title={`${STATUS_META[status].label}: ${count} (${Math.round(widthPct)}%) — click to filter`}
                  aria-label={`${status}: ${count} applications (${Math.round(widthPct)}%)`}
                />
              );
            })
          )}
        </div>

        <div className="pipeline-legend">
          {STATUSES.map((status) => {
            const isSelected = activeStatus === status;
            return (
              <button
                key={status}
                type="button"
                className={`legend-item ${isSelected ? 'is-active' : ''}`}
                onClick={() => onSelectStatus(isSelected ? 'All' : status)}
              >
                <span
                  className="legend-dot"
                  style={{ backgroundColor: STATUS_META[status].color }}
                />
                <span>{status}</span>
                <span className="legend-count">{counts[status]}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
