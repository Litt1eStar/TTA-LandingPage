import React from 'react';
import { statsTableBands } from '../data/statsTableData';
import { toStatsList } from '../lib/statsList';

const TONE = {
  orange: 'var(--gradient-primary)',
  blue: 'var(--gradient-blue)',
  gold: 'linear-gradient(135deg, #FFD34D, #FFB21E)',
  navy: 'linear-gradient(135deg, #1B2A55, #0E1A33)'
};

// Shown instead of the wide table on phones (CSS: .stats-list / .stats-table-desktop)
export default function StatsList() {
  return (
    <div className="stats-list">
      {toStatsList(statsTableBands).map((g) => (
        <div key={g.label || 'other'} className="stats-list-group">
          {g.label && (
            <div className="stats-list-head" style={{ background: TONE[g.tone] || TONE.navy }}>
              {g.label}
            </div>
          )}
          <ul>
            {g.rows.map((r) => (
              <li key={r.label}>
                <span>{r.label}</span>
                <strong data-count>{r.count}</strong>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
