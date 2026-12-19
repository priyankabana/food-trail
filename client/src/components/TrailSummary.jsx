import { formatMoney } from '../utils.js';

// The numbers at the top of a trail, and the "Plan best route" button.
export default function TrailSummary({ trail, planning, onPlan }) {
  const { summary, plan, stops, budget } = trail;
  const dayEndsAt = summary.schedule.at(-1)?.leaveAt;
  const closedCount = summary.schedule.filter((entry) => entry.status === 'closed').length;
  const savedKm = plan ? plan.kmBefore - plan.kmAfter : 0;

  return (
    <div className="card summary">
      <div className="stats">
        <div className="stat">
          <strong>{summary.totalKm} km</strong>
          <span>total travel</span>
        </div>
        <div className="stat">
          <strong>{dayEndsAt || '–'}</strong>
          <span>day ends</span>
        </div>
        <div className="stat">
          <strong className={summary.overBudget ? 'text-red' : ''}>{formatMoney(summary.totalCost)}</strong>
          <span>{budget ? `of ${formatMoney(budget)} budget` : 'estimated cost'}</span>
        </div>
      </div>

      {closedCount > 0 && (
        <p className="badge badge-closed">
          ⚠️ {closedCount} {closedCount === 1 ? 'place is' : 'places are'} closed by the time you arrive
        </p>
      )}
      {summary.overBudget && <p className="badge badge-closed">⚠️ This trail costs more than your budget</p>}

      {plan && (
        <p className="plan-result">
          {savedKm > 0.05
            ? `✨ Planned: ${plan.kmBefore} km → ${plan.kmAfter} km. You save ${savedKm.toFixed(1)} km.`
            : '✨ This is already the shortest order we could find.'}
        </p>
      )}

      <button className="btn btn-primary btn-wide" onClick={onPlan} disabled={planning || stops.length < 2}>
        {planning ? 'Planning…' : plan ? 'Plan again' : '🧭 Plan best route'}
      </button>
      {stops.length < 2 && <p className="muted small center">Add at least 2 spots to plan a route.</p>}
    </div>
  );
}
