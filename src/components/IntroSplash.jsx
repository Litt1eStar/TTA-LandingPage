import React, { useEffect, useState } from 'react';

export default function IntroSplash({ onComplete }) {
  const [stage, setStage] = useState('in'); // 'in', 'out', 'done'

  useEffect(() => {
    // Stage 1: Quick entrance hold (550ms) so LCP on main content isn't delayed
    const timer1 = setTimeout(() => {
      setStage('out');
    }, 550);

    // Stage 2: Exit fade out completes at 900ms
    const timer2 = setTimeout(() => {
      setStage('done');
      onComplete?.();
    }, 900);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [onComplete]);

  if (stage === 'done') return null;

  return (
    <div
      onClick={() => {
        setStage('done');
        onComplete?.();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        backgroundColor: '#ffffff',
        display: 'grid',
        placeItems: 'center',
        opacity: stage === 'out' ? 0 : 1,
        transition: 'opacity 0.35s ease-in-out',
        pointerEvents: stage === 'out' ? 'none' : 'auto',
        cursor: 'pointer'
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '24px',
          transform: stage === 'out' ? 'scale(1.03)' : 'scale(1)',
          transition: 'transform 0.35s ease-in-out'
        }}
      >
        <img
          src="/assets/logo.webp"
          alt="Thailand Teaching Academy Award"
          width="1100"
          height="497"
          fetchPriority="high"
          decoding="async"
          style={{
            width: 'min(70vw, 580px)',
            height: 'auto',
            display: 'block',
            animation: 'ttaPop 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) forwards'
          }}
        />
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            color: '#5B6478',
            fontFamily: 'var(--font-family-base)'
          }}
        >
          <span>คลิกที่ใดก็ได้เพื่อข้าม</span>
        </div>
      </div>
    </div>
  );
}
