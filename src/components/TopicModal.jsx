import React, { Fragment, useEffect, useRef, useState } from 'react';
import { topicDetailsReady } from '../data/topicsData';
import { resolveTopicDetails } from '../lib/topicDetails';
import ImagePlaceholder from './ImagePlaceholder';

export default function TopicModal({ topic, onClose, onToast }) {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedGroupIdx, setSelectedGroupIdx] = useState(0);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const tabRefs = useRef([]);
  // App passes a new onClose on every render; keep the latest in a ref so the effect below
  // runs once per opening instead of re-running (and re-focusing) on every parent render
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // While open: lock page scroll, move focus into the dialog and keep it there (Tab wraps),
  // close on Escape, and hand focus back to whatever opened the dialog on close.
  useEffect(() => {
    const opener = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )].filter((el) => !el.disabled && el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      // preventScroll: a button that closes and scrolls elsewhere (hotels) must not be undone
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    setSelectedGroupIdx(0);
    setActiveTab(0);
  }, [topic?.id]);

  if (!topic) return null;

  const groups = topic.groups || [];
  const selectedGroup = groups[selectedGroupIdx] || groups[0] || null;
  const details = resolveTopicDetails(topic, selectedGroup);

  const frameGradient =
    topic.tone === 'orange'
      ? 'linear-gradient(150deg, #FFC23A, #FF7A1A 55%, #FF4D1A)'
      : 'linear-gradient(150deg, #45BBFF, #1F7BFF 55%, #2A55F0)';

  const tabs = [
    { label: 'กติกาการแข่งขัน', icon: 'gavel' },
    { label: 'สถานที่แข่ง', icon: 'location_on' },
    { label: 'เกณฑ์การให้คะแนน', icon: 'star' },
    { label: 'กำหนดการแข่งขัน', icon: 'schedule' }
  ];

  // Left/Right/Home/End move between tabs, as in a native tab widget
  const handleTabKey = (e, idx) => {
    const last = tabs.length - 1;
    const next = { ArrowRight: idx === last ? 0 : idx + 1, ArrowLeft: idx === 0 ? last : idx - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setActiveTab(next);
    tabRefs.current[next]?.focus();
  };

  // Tabs whose content has not been published yet show the Coming soon panel instead
  const tabReady = topicDetailsReady && Boolean([details.rules, true, details.scoring, details.agenda][activeTab]);

  // No downloadable documents yet
  const handleDownloadRules = () => {
    onToast?.(`เอกสาร${topic.name} กำลังอยู่ระหว่างจัดทำ (Coming soon)`);
  };

  const handleOpenMap = () => {
    onToast?.(`กำลังเปิดแผนที่สำหรับ ${details.venue}`);
    window.open('https://maps.google.com/?q=King+Mongkut%27s+University+of+Technology+Thonburi', '_blank');
  };

  const handleOpenHotels = () => {
    onToast?.('ดูรายชื่อโรงแรมใกล้เคียงในส่วน "ข่าวสารประชาสัมพันธ์"');
    const el = document.getElementById('news');
    if (el) {
      onClose();
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 150,
        backgroundColor: 'rgba(9, 18, 40, 0.65)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
        display: 'grid',
        placeItems: 'center',
        padding: '20px',
        animation: 'ttaFade 0.2s ease'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={topic.name}
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '880px',
          maxHeight: 'calc(100vh - 40px)',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '30px',
          overflow: 'hidden',
          backgroundColor: '#ffffff',
          boxShadow: '0 50px 100px -30px rgba(0, 0, 0, 0.55)',
          animation: 'ttaPop 0.35s cubic-bezier(0.2, 0.8, 0.2, 1)'
        }}
      >
        {/* Modal Header */}
        <div
          className="on-dark topic-modal-head"
          style={{
            position: 'relative',
            flex: 'none',
            padding: '32px 34px 0',
            background: frameGradient,
            color: '#ffffff',
            overflow: 'hidden'
          }}
        >
          {/* Decorative ambient bubble */}
          <div
            style={{
              position: 'absolute',
              right: '-80px',
              top: '-120px',
              width: '340px',
              height: '340px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0) 70%)',
              pointerEvents: 'none'
            }}
          />

          {/* Close Button */}
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label="ปิด"
            style={{
              position: 'absolute',
              top: '18px',
              right: '18px',
              zIndex: 10,
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.22)',
              color: '#ffffff',
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
              border: 'none',
              transition: 'background-color 0.2s ease'
            }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.38)')}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.22)')}
          >
            <span className="icon" aria-hidden="true" style={{ fontSize: '22px' }}>close</span>
          </button>

          {/* Header Metadata */}
          <div
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: '20px',
              flexWrap: 'wrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              {topic.mascot && (
                <img
                  src={topic.mascot}
                  alt=""
                  width="56"
                  height="56"
                  decoding="async"
                  style={{
                    width: '56px',
                    height: '56px',
                    objectFit: 'contain',
                    flexShrink: 0,
                    filter: 'drop-shadow(0 6px 12px rgba(0, 0, 0, 0.22))'
                  }}
                />
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div
                  style={{
                    font: '600 13px ui-monospace, Menlo, monospace',
                    letterSpacing: '0.1em',
                    opacity: 0.95
                  }}
                >
                  รายการแข่งขันที่ {topic.n}
                </div>
                <h2
                  style={{
                    margin: 0,
                    font: '700 38px/1.15 var(--font-family-base)',
                    letterSpacing: '-0.01em'
                  }}
                >
                  {topic.name}
                </h2>
                <div style={{ font: '500 16px var(--font-family-base)', opacity: 0.92 }}>
                  {topic.sub}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginRight: '40px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.22)',
                  font: '600 13px var(--font-family-base)'
                }}
              >
                <span className="icon" aria-hidden="true" style={{ fontSize: '18px' }}>groups</span>
                {topic.type} · {topic.people}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.22)',
                  font: '600 13px var(--font-family-base)'
                }}
              >
                <span className="icon" aria-hidden="true" style={{ fontSize: '18px' }}>event</span>
                {topic.date}
              </span>
            </div>
          </div>

          <p
            className="topic-modal-desc"
            style={{
              position: 'relative',
              margin: '16px 0 22px',
              maxWidth: '640px',
              font: '400 15px/1.6 var(--font-family-base)',
              opacity: 0.96
            }}
          >
            {topic.desc}
          </p>

          {/* Competitions / Subject groups inside this category */}
          {groups.length > 0 && (
            <ul
              aria-label="รายการแข่งขันในประเภทนี้"
              className="topic-modal-groups"
              style={{
                position: 'relative',
                listStyle: 'none',
                margin: '-6px 0 22px',
                padding: 0,
                display: 'flex',
                flexWrap: 'wrap',
                gap: '8px'
              }}
            >
              {groups.map((g, idx) => {
                const isSelected = idx === selectedGroupIdx;
                return (
                  <li key={g.name}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedGroupIdx(idx)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '999px',
                        backgroundColor: isSelected ? '#0E1A33' : 'rgba(255, 255, 255, 0.94)',
                        color: isSelected ? '#ffffff' : '#0E1A33',
                        boxShadow: isSelected ? '0 6px 16px rgba(14, 26, 51, 0.3)' : 'none',
                        font: `${isSelected ? 700 : 600} 13px var(--font-family-base)`,
                        transition: 'background-color 0.2s ease, color 0.2s ease, box-shadow 0.2s ease',
                        whiteSpace: 'nowrap'
                      }}
                    >
                      {g.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Navigation Tabs */}
          <div
            role="tablist"
            style={{
              position: 'relative',
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              scrollbarWidth: 'none'
            }}
          >
            {tabs.map((tab, idx) => {
              const isSelected = activeTab === idx;
              return (
                <button
                  key={tab.label}
                  ref={(el) => (tabRefs.current[idx] = el)}
                  id={`topic-tab-${idx}`}
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls="topic-tabpanel"
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(idx)}
                  onKeyDown={(e) => handleTabKey(e, idx)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    flex: 'none',
                    padding: '13px 18px 14px',
                    borderRadius: '16px 16px 0 0',
                    backgroundColor: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.18)',
                    color: isSelected ? '#0E1A33' : '#ffffff',
                    font: '600 15px var(--font-family-base)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <span className="icon" aria-hidden="true" style={{ fontSize: '20px' }}>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Body Contents */}
        <div
          id="topic-tabpanel"
          role="tabpanel"
          aria-labelledby={`topic-tab-${activeTab}`}
          tabIndex={0}
          style={{
            flex: 1,
            minHeight: '260px',
            overflowY: 'auto',
            padding: '28px 34px 30px'
          }}
        >
          {!tabReady && (
            <div
              key={`${activeTab}-${selectedGroup?.name || 'main'}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                gap: '12px',
                minHeight: '200px',
                padding: '32px 24px',
                borderRadius: '20px',
                backgroundColor: '#F6F8FC',
                border: '1px solid var(--color-border-subtle)',
                animation: 'ttaFadeUp 0.3s ease'
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '18px',
                  background: frameGradient,
                  color: '#ffffff',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 12px 24px -12px rgba(14, 26, 51, 0.35)'
                }}
              >
                <span className="icon" aria-hidden="true" style={{ fontSize: '28px' }}>
                  {tabs[activeTab].icon}
                </span>
              </div>
              {selectedGroup && (
                <span
                  style={{
                    padding: '4px 14px',
                    borderRadius: '999px',
                    backgroundColor: '#ffffff',
                    border: '1px solid var(--color-border)',
                    color: '#0E1A33',
                    font: '600 13px var(--font-family-base)'
                  }}
                >
                  {selectedGroup.name}
                </span>
              )}
              <div style={{ font: '700 22px/1.3 var(--font-family-base)', color: '#0E1A33' }}>
                {tabs[activeTab].label} — Coming soon
              </div>
              <p style={{ margin: 0, maxWidth: '460px', font: '400 15px/1.6 var(--font-family-base)', color: '#5B6478' }}>
                {selectedGroup
                  ? `รายละเอียด${tabs[activeTab].label}สำหรับ “${selectedGroup.name}” อยู่ระหว่างการยืนยันจากคณะกรรมการ จะประกาศให้ทราบเร็วๆ นี้`
                  : `รายละเอียด${tabs[activeTab].label}ของ${topic.name} อยู่ระหว่างการยืนยันจากคณะกรรมการ จะประกาศให้ทราบเร็วๆ นี้`}
              </p>
            </div>
          )}

          {/* Tab 0: กติกาการแข่งขัน (Rules) */}
          {tabReady && activeTab === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', animation: 'ttaFadeUp 0.3s ease' }}>
              {details.rules.map((ruleText, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    gap: '14px',
                    alignItems: 'flex-start',
                    padding: '14px 18px',
                    borderRadius: '16px',
                    backgroundColor: '#F6F8FC'
                  }}
                >
                  <span
                    style={{
                      flex: 'none',
                      width: '32px',
                      height: '32px',
                      borderRadius: '10px',
                      display: 'grid',
                      placeItems: 'center',
                      background: frameGradient,
                      color: '#ffffff',
                      font: '700 14px var(--font-family-base)'
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span
                    style={{
                      paddingTop: '4px',
                      font: '400 16px/1.55 var(--font-family-base)',
                      color: '#26304A'
                    }}
                  >
                    {ruleText}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Tab 1: สถานที่แข่ง (Venue) */}
          {tabReady && activeTab === 1 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '24px',
                animation: 'ttaFadeUp 0.3s ease'
              }}
            >
              <div
                style={{
                  position: 'relative',
                  minHeight: '240px',
                  borderRadius: '20px',
                  overflow: 'hidden'
                }}
              >
                <ImagePlaceholder
                  icon="map"
                  text="แผนที่ / ภาพสถานที่แข่งขัน"
                  height="100%"
                  borderRadius="20px"
                  style={{ minHeight: '240px' }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <span className="icon" aria-hidden="true" style={{ fontSize: '28px', color: '#FF6A1A', marginTop: '2px' }}>
                    location_on
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <div style={{ font: '700 20px/1.3 var(--font-family-base)', color: '#0E1A33' }}>
                      {details.venue}
                    </div>
                    <div style={{ font: '400 15px/1.5 var(--font-family-base)', color: '#5B6478' }}>
                      {details.building}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                  <div style={{ padding: '12px 14px', borderRadius: '14px', backgroundColor: '#F6F8FC' }}>
                    <div style={{ font: '400 12px var(--font-family-base)', color: '#5B6478' }}>วันที่แข่งขัน</div>
                    <div style={{ font: '600 15px var(--font-family-base)', marginTop: '2px' }}>{topic.date}</div>
                  </div>
                  <div style={{ padding: '12px 14px', borderRadius: '14px', backgroundColor: '#F6F8FC' }}>
                    <div style={{ font: '400 12px var(--font-family-base)', color: '#5B6478' }}>เวลาลงทะเบียน</div>
                    <div style={{ font: '600 15px var(--font-family-base)', marginTop: '2px' }}>{details.checkin || 'รอประกาศ'}</div>
                  </div>
                </div>

                <div style={{ font: '400 15px/1.6 var(--font-family-base)', color: '#3A4560' }}>
                  มหาวิทยาลัยเทคโนโลยีพระจอมเกล้าธนบุรี (บางมด) 126 ถนนประชาอุทิศ แขวงบางมด เขตทุ่งครุ กรุงเทพฯ 10140
                </div>

                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: 'auto' }}>
                  <button
                    onClick={handleOpenMap}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      height: '46px',
                      padding: '0 18px',
                      borderRadius: '14px',
                      backgroundColor: '#0E1A33',
                      color: '#ffffff',
                      font: '600 14px var(--font-family-base)',
                      cursor: 'pointer'
                    }}
                  >
                    <span className="icon" aria-hidden="true" style={{ fontSize: '20px' }}>map</span>
                    <span>เปิดแผนที่ Google Maps</span>
                  </button>
                  <button
                    onClick={handleOpenHotels}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      height: '46px',
                      padding: '0 18px',
                      borderRadius: '14px',
                      border: '1.5px solid #E1E6EF',
                      backgroundColor: '#ffffff',
                      color: '#0E1A33',
                      font: '600 14px var(--font-family-base)',
                      cursor: 'pointer'
                    }}
                  >
                    <span className="icon" aria-hidden="true" style={{ fontSize: '20px' }}>hotel</span>
                    <span>โรงแรมใกล้เคียง</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: เกณฑ์การให้คะแนน (Scoring) */}
          {tabReady && activeTab === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', animation: 'ttaFadeUp 0.3s ease' }}>
              {details.scoring.map((criterion, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    padding: '14px 18px',
                    borderRadius: '16px',
                    backgroundColor: '#F6F8FC'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '16px' }}>
                    <span style={{ font: '500 16px/1.4 var(--font-family-base)', color: '#26304A' }}>
                      {criterion.label}
                    </span>
                    <span style={{ flex: 'none', font: '700 20px var(--font-family-base)', color: '#0E1A33' }}>
                      {criterion.pts}
                      <span style={{ font: '500 13px var(--font-family-base)', color: '#5B6478' }}> คะแนน</span>
                    </span>
                  </div>
                  <div style={{ height: '8px', borderRadius: '8px', backgroundColor: '#E4E9F2', overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: criterion.pct,
                        borderRadius: '8px',
                        background: frameGradient,
                        transition: 'width 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)'
                      }}
                    />
                  </div>
                </div>
              ))}

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '16px 20px',
                  borderRadius: '16px',
                  backgroundColor: '#0E1A33',
                  color: '#ffffff'
                }}
              >
                <span style={{ font: '600 16px var(--font-family-base)' }}>คะแนนรวม</span>
                <span style={{ font: '700 24px var(--font-family-base)' }}>
                  {details.scoringTotal} <span style={{ font: '500 13px var(--font-family-base)', opacity: 0.8 }}>คะแนน</span>
                </span>
              </div>

              {details.scoringNote && (
                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-start',
                    padding: '12px 16px',
                    borderRadius: '14px',
                    border: '1px solid var(--color-border-subtle)',
                    backgroundColor: '#ffffff',
                    font: '400 14px/1.6 var(--font-family-base)',
                    color: '#3A4560'
                  }}
                >
                  <span className="icon" aria-hidden="true" style={{ flex: 'none', fontSize: '20px', color: '#FF6A1A' }}>
                    emoji_events
                  </span>
                  <span>{details.scoringNote}</span>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: กำหนดการแข่งขัน (Agenda) */}
          {tabReady && activeTab === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', animation: 'ttaFadeUp 0.3s ease' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  marginBottom: '16px',
                  font: '600 15px var(--font-family-base)',
                  color: '#0E1A33'
                }}
              >
                <span className="icon" aria-hidden="true" style={{ fontSize: '20px', color: '#FF6A1A' }}>
                  calendar_month
                </span>
                <span>{topic.date}</span>
              </div>

              {details.agenda.map((slot, idx) => (
                <Fragment key={idx}>
                {slot.day && slot.day !== details.agenda[idx - 1]?.day && (
                  <div
                    style={{
                      margin: idx === 0 ? '0 0 6px' : '14px 0 6px',
                      font: '700 14px var(--font-family-base)',
                      color: '#FF6A1A'
                    }}
                  >
                    {slot.day}
                  </div>
                )}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '72px 24px minmax(0, 1fr)',
                    gap: '14px',
                    alignItems: 'stretch'
                  }}
                >
                  <div
                    style={{
                      paddingTop: '12px',
                      font: '700 16px var(--font-family-base)',
                      color: '#0E1A33',
                      fontVariantNumeric: 'tabular-nums'
                    }}
                  >
                    {slot.time}
                  </div>
                  <div style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
                    <div style={{ position: 'absolute', top: 0, bottom: 0, width: '2px', backgroundColor: '#E4E9F2' }} />
                    <div
                      style={{
                        position: 'relative',
                        marginTop: '15px',
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        background: frameGradient,
                        boxShadow: '0 0 0 4px #ffffff'
                      }}
                    />
                  </div>
                  <div
                    style={{
                      margin: '4px 0',
                      padding: '10px 16px',
                      borderRadius: '14px',
                      backgroundColor: '#F6F8FC',
                      font: '400 16px/1.5 var(--font-family-base)',
                      color: '#26304A'
                    }}
                  >
                    {slot.text}
                  </div>
                </div>
                </Fragment>
              ))}
            </div>
          )}
        </div>

        {/* Modal Action Bar */}
        <div
          style={{
            flex: 'none',
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            padding: '16px 34px 20px',
            borderTop: '1px solid #EDEFF4',
            backgroundColor: '#ffffff'
          }}
        >
          <button
            onClick={handleDownloadRules}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              height: '50px',
              padding: '0 22px',
              borderRadius: '14px',
              border: '1.5px solid #E1E6EF',
              backgroundColor: '#ffffff',
              color: '#0E1A33',
              font: '600 15px var(--font-family-base)',
              cursor: 'pointer'
            }}
          >
            <span className="icon" aria-hidden="true" style={{ fontSize: '20px' }}>download</span>
            <span>ดาวน์โหลดเอกสาร</span>
          </button>
        </div>
      </div>
    </div>
  );
}
