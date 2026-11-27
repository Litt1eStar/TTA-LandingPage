import React, { useState, useRef, useEffect } from 'react';
import { venuesIsSample } from '../data/venuesData';
import { buildingsWithTopics, mapScrollLeft } from '../lib/venueBuildings';
import VenueList from './VenueList';
import SampleBadge from './SampleBadge';

const buildings = buildingsWithTopics();

export default function Venues() {
  const [activeCode, setActiveCode] = useState(null);
  const scrollerRef = useRef(null);

  // Phones: the map is wider than the screen, so start scrolled to where the pins are
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const centre = () => { el.scrollLeft = mapScrollLeft(buildings, el.scrollWidth, el.clientWidth); };
    let width = el.clientWidth;
    // Phones fire resize when the URL bar shows/hides; only re-centre when the box width really changes
    const onResize = () => { if (el.clientWidth !== width) { width = el.clientWidth; centre(); } };
    centre();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return (
    <section
      id="venues"
      style={{ position: 'relative', padding: '110px 24px 120px', backgroundColor: 'var(--color-surface-gray)' }}
    >
      <div className="section-header">
        <h2 className="section-title">สถานที่แข่งขัน</h2>
        <div className="section-bar" />
        <p className="section-subtitle">
          <span className="only-desktop">ชี้หรือแตะที่รหัสอาคารบนแผนที่เพื่อดูว่าแต่ละอาคารมีการแข่งขันอะไรบ้าง</span>
          <span className="only-phone">เลื่อนแผนที่เพื่อดูอาคาร หรือดูรายการการแข่งขันของแต่ละอาคารด้านล่าง</span>
        </p>
        {venuesIsSample && <SampleBadge />}
      </div>

      <div className="wide" style={{ maxWidth: '1100px', margin: '0 auto' }}>
        {/* Campus map with building markers */}
        <div
          ref={scrollerRef}
          className="reveal venue-map-scroller"
          style={{
            borderRadius: '24px',
            backgroundColor: '#ffffff',
            boxShadow: '0 24px 50px -30px rgba(14, 26, 51, 0.35)',
            overflowX: 'auto',
            overflowY: 'hidden',
            WebkitOverflowScrolling: 'touch'
          }}
        >
          {/* Minimum width keeps markers apart on phones; the map scrolls sideways instead */}
          <div style={{ position: 'relative', minWidth: '720px' }} onMouseLeave={() => setActiveCode(null)}>
            {/* width/height reserve the space before the image loads, so the page doesn't jump */}
            <img
              src="/assets/kmutt-campus-map.webp"
              alt="แผนผังมหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี (มจธ. บางมด)"
              width="2024"
              height="1428"
              loading="lazy"
              decoding="async"
              style={{ display: 'block', width: '100%', height: 'auto' }}
            />

            {buildings.map((b) => {
              const active = activeCode === b.code;
              // Keep the tooltip inside the map: open it to the left for buildings on the right half.
              const openLeft = b.x > 55;
              return (
                <div
                  key={b.code}
                  style={{
                    position: 'absolute',
                    left: `${b.x}%`,
                    top: `${b.y}%`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: active ? 3 : 2
                  }}
                >
                  <button
                    type="button"
                    className="venue-pin"
                    aria-label={`อาคาร ${b.code}${b.cb ? ` (${b.cb})` : ''}`}
                    aria-expanded={active}
                    onMouseEnter={() => setActiveCode(b.code)}
                    onFocus={() => setActiveCode(b.code)}
                    onBlur={() => setActiveCode(null)}
                    // A tap fires mouseenter before click, so click only ever opens; blur closes it
                    onClick={() => setActiveCode(b.code)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '5px 10px 5px 7px',
                      borderRadius: '999px',
                      background: active ? 'var(--gradient-blue)' : 'var(--gradient-primary)',
                      color: '#ffffff',
                      font: '700 13px var(--font-family-base)',
                      boxShadow: '0 8px 16px -6px rgba(14, 26, 51, 0.55)',
                      border: '2px solid #ffffff',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    <span className="icon" aria-hidden="true" style={{ fontSize: '16px' }}>location_on</span>
                    {b.code}
                  </button>

                  {active && (
                    <div
                      role="tooltip"
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 10px)',
                        [openLeft ? 'right' : 'left']: '-8px',
                        width: '240px',
                        padding: '14px 16px',
                        borderRadius: '16px',
                        backgroundColor: '#ffffff',
                        boxShadow: '0 20px 40px -16px rgba(14, 26, 51, 0.45)',
                        border: '1px solid var(--color-border)',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ font: '700 16px var(--font-family-base)', color: '#0E1A33', marginBottom: '8px' }}>
                        อาคาร {b.code}{b.cb && ` (${b.cb})`}
                      </div>
                      {b.topics.length === 0 ? (
                        <div style={{ font: '400 14px var(--font-family-base)', color: 'var(--color-ink-400)' }}>
                          ยังไม่มีการแข่งขัน
                        </div>
                      ) : (
                        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: '8px' }}>
                          {b.topics.map((t) => (
                            <li key={t.id} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                              <span className="icon" aria-hidden="true" style={{ fontSize: '18px', color: 'var(--color-primary)' }}>
                                {t.icon}
                              </span>
                              <span>
                                <span style={{ display: 'block', font: '600 14px var(--font-family-base)', color: '#0E1A33' }}>
                                  {t.name}
                                </span>
                                <span style={{ display: 'block', font: '400 12px var(--font-family-base)', color: 'var(--color-ink-400)' }}>
                                  {t.building} · {t.date}
                                </span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <VenueList buildings={buildings} />
      </div>
    </section>
  );
}
