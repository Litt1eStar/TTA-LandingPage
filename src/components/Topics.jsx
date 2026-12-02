import React from 'react';
import { topicsData } from '../data/topicsData';

export default function Topics({ onSelectTopic }) {
  // Cards are divs with role="button", so they need the keys a real button responds to
  const onCardKey = (topic) => (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelectTopic(topic);
    }
  };

  return (
    <section
      id="topics"
      style={{
        position: 'relative',
        padding: '110px 24px 120px',
        background: 'linear-gradient(180deg, #FFF7EE 0%, #FFFFFF 55%, #EEF5FF 100%)',
        overflow: 'hidden'
      }}
    >
      <div className="section-header">
        <h2 className="section-title">หัวข้อการแข่งขัน</h2>
        <div className="section-bar" />
        <p className="section-subtitle">คลิกที่การ์ดเพื่อดูรายละเอียด กติกา เกณฑ์ และกำหนดการแต่ละรายการ</p>
        <p className="topics-checkin-notice" role="note">
          <span className="icon" aria-hidden="true">schedule</span>
          ทุกประเภทการแข่งขันขอให้มารายงานตัวก่อนเริ่มการแข่งขัน 30 นาที
        </p>
      </div>

      {/* Desktop Circuit Map Layout (screen width >= 1024px) */}
      <div className="topics-desktop-circuit">
        <div
          className="reveal wide"
          style={{
            position: 'relative',
            maxWidth: '1100px',
            margin: '0 auto',
            aspectRatio: '1100 / 680'
          }}
        >
          {/* SVG Circuit Line: passes through each card's pin (top-centre, mapX + 90, mapY) */}
          <svg
            viewBox="0 0 1100 680"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              overflow: 'visible'
            }}
            aria-hidden="true"
          >
            <path
              d="M90 30 C 180 30, 230 105, 320 105 C 410 105, 460 30, 550 30 C 640 30, 690 105, 780 105 C 870 105, 920 30, 1010 30 C 1150 30, 1150 455, 990 455 C 880 455, 820 360, 710 360 C 600 360, 540 455, 430 455 C 320 455, 260 360, 150 360 C -40 360, -40 30, 90 30"
              fill="none"
              stroke="#FF8A1F"
              strokeWidth="2.5"
              strokeDasharray="6 7"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {/* Plotted Category Cards */}
          {topicsData.map((topic) => {
            const isOrange = topic.tone === 'orange';
            const frameBg = isOrange
              ? 'linear-gradient(150deg, #FFC23A, #FF7A1A 55%, #FF4D1A)'
              : 'linear-gradient(150deg, #45BBFF, #1F7BFF 55%, #2A55F0)';
            const shadow = isOrange
              ? '0 22px 36px -22px rgba(255, 90, 26, 0.8)'
              : '0 22px 36px -22px rgba(31, 123, 255, 0.8)';
            const iconColor = isOrange ? '#E4561A' : '#1F6FE8';
            const pinShade = isOrange ? '#C9480F' : '#1A55C4';

            return (
              <div
                key={topic.id}
                onClick={() => onSelectTopic(topic)}
                role="button"
                tabIndex={0}
                onKeyDown={onCardKey(topic)}
                aria-label={`${topic.name}: ดูรายละเอียด`}
                style={{
                  position: 'absolute',
                  left: topic.leftPct,
                  top: topic.topPct,
                  width: '16.36%',
                  height: '29.41%',
                  containerType: 'inline-size',
                  cursor: 'pointer',
                  transition: 'transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)'
                }}
                className="circuit-card-node"
              >
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '12cqw',
                    padding: '21cqw 5cqw 5cqw',
                    background: frameBg,
                    boxShadow: shadow
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      overflow: 'hidden',
                      borderRadius: '8.5cqw',
                      backgroundColor: '#ffffff',
                      padding: '5.5cqw 5.5cqw 5cqw',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1.5cqw',
                      boxShadow: 'inset 0 -3px 0 rgba(14, 26, 51, 0.05)'
                    }}
                  >
                    <div
                      style={{
                        font: '700 10cqw/1.15 var(--font-family-base)',
                        color: '#0E1A33',
                        textAlign: 'center',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {topic.name}
                    </div>
                    {topic.mascot ? (
                      <img
                        src={topic.mascot}
                        alt=""
                        width="80"
                        height="80"
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: '34cqw',
                          height: '34cqw',
                          objectFit: 'contain',
                          display: 'block'
                        }}
                      />
                    ) : (
                      <span
                        className="icon"
                        aria-hidden="true"
                        style={{
                          fontSize: '25cqw',
                          color: iconColor
                        }}
                      >
                        {topic.icon}
                      </span>
                    )}
                    <div
                      style={{
                        flex: 'none',
                        width: '100%',
                        height: '14cqw',
                        borderRadius: '999px',
                        display: 'grid',
                        placeItems: 'center',
                        background: frameBg,
                        color: '#ffffff',
                        font: '600 max(13px, 6.6cqw) var(--font-family-base)',
                        transition: 'filter 0.2s ease'
                      }}
                    >
                      ดูเพิ่มเติม
                    </div>
                  </div>
                </div>

                {/* Metallic Pin on top */}
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '-12cqw',
                    width: '27cqw',
                    height: '27cqw',
                    marginLeft: '-13.5cqw',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle at 38% 32%, #FFFFFF, #E9EEF7 45%, #B9C4D8)',
                    boxShadow: `0 3cqw 0 ${pinShade}, 0 12px 18px -6px rgba(14, 26, 51, 0.45)`
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile/Tablet Grid View (screen width < 1024px) */}
      <div className="topics-mobile-grid">
        <div
          className="reveal topics-grid"
          style={{
            maxWidth: '900px',
            margin: '0 auto',
            display: 'grid',
            // Columns are set in index.css (.topics-grid): two per row on phones, three on tablets
            gap: '32px 14px',
            paddingTop: '20px'
          }}
        >
          {topicsData.map((topic) => {
            const isOrange = topic.tone === 'orange';
            const frameBg = isOrange
              ? 'linear-gradient(150deg, #FFC23A, #FF7A1A 55%, #FF4D1A)'
              : 'linear-gradient(150deg, #45BBFF, #1F7BFF 55%, #2A55F0)';
            const shadow = isOrange
              ? '0 16px 28px -14px rgba(255, 90, 26, 0.6)'
              : '0 16px 28px -14px rgba(31, 123, 255, 0.6)';
            const iconColor = isOrange ? '#E4561A' : '#1F6FE8';
            const pinShade = isOrange ? '#C9480F' : '#1A55C4';

            return (
              <div
                key={topic.id}
                onClick={() => onSelectTopic(topic)}
                role="button"
                tabIndex={0}
                onKeyDown={onCardKey(topic)}
                aria-label={`${topic.name}: ดูรายละเอียด`}
                style={{
                  position: 'relative',
                  paddingTop: '16px',
                  cursor: 'pointer'
                }}
              >
                {/* Pin on top */}
                <div
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: '2px',
                    width: '32px',
                    height: '32px',
                    marginLeft: '-16px',
                    borderRadius: '50%',
                    background: 'radial-gradient(circle at 38% 32%, #FFFFFF, #E9EEF7 45%, #B9C4D8)',
                    boxShadow: `0 3px 0 ${pinShade}, 0 8px 14px -4px rgba(14, 26, 51, 0.45)`,
                    zIndex: 2
                  }}
                />

                <div
                  style={{
                    borderRadius: '20px',
                    padding: '24px 8px 8px',
                    background: frameBg,
                    boxShadow: shadow,
                    transition: 'transform 0.25s ease'
                  }}
                  className="mobile-topic-inner"
                >
                  <div
                    style={{
                      borderRadius: '14px',
                      backgroundColor: '#ffffff',
                      padding: '16px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '12px',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ font: '700 17px var(--font-family-base)', color: '#0E1A33' }}>
                      {topic.name}
                    </div>
                    {topic.mascot ? (
                      <img
                        src={topic.mascot}
                        alt=""
                        width="64"
                        height="64"
                        loading="lazy"
                        decoding="async"
                        style={{
                          width: '64px',
                          height: '64px',
                          objectFit: 'contain',
                          display: 'block'
                        }}
                      />
                    ) : (
                      <span
                        className="icon"
                        aria-hidden="true"
                        style={{
                          fontSize: '40px',
                          height: '64px',
                          display: 'grid',
                          placeItems: 'center',
                          color: iconColor
                        }}
                      >
                        {topic.icon}
                      </span>
                    )}
                    <div
                      style={{
                        width: '100%',
                        padding: '6px 0',
                        borderRadius: '999px',
                        background: frameBg,
                        color: '#ffffff',
                        font: '600 13px var(--font-family-base)'
                      }}
                    >
                      ดูเพิ่มเติม
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        .circuit-card-node:hover {
          transform: translateY(-8px) rotate(-1deg);
        }

        .mobile-topic-inner:hover {
          transform: translateY(-6px);
        }

        @media (min-width: 1024px) {
          .topics-desktop-circuit {
            display: block;
          }
          .topics-mobile-grid {
            display: none;
          }
        }

        @media (max-width: 1023px) {
          .topics-desktop-circuit {
            display: none;
          }
          .topics-mobile-grid {
            display: block;
          }
        }
      `}</style>
    </section>
  );
}
