import React from 'react';

// Phones: the same information as the map tooltips, as a list under the map.
export default function VenueList({ buildings }) {
  return (
    <ul className="venue-list">
      {buildings.map((b) => (
        <li key={b.code}>
          <div className="venue-list-head">
            <span className="icon" aria-hidden="true">location_on</span>
            อาคาร {b.code}{b.cb && ` (${b.cb})`}
          </div>
          {b.topics.length === 0 ? (
            <p className="venue-list-empty">ยังไม่มีการแข่งขัน</p>
          ) : (
            <ul>
              {b.topics.map((t) => (
                <li key={t.id}>
                  <strong>{t.name}</strong>
                  <span>{t.building} · {t.date}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
