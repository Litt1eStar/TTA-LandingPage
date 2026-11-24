import React from 'react';

export default function Hero({ onOpenLogin, onShowResults }) {
  return (
    <section
      id="home"
      style={{
        position: 'relative',
        paddingTop: '100px',
        paddingBottom: '44px',
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #FFF3E6 0%, #FFFFFF 42%, #E6F1FF 100%)',
        overflow: 'hidden'
      }}
    >
      {/* Background ambient lighting orbs */}
      <div
        style={{
          position: 'absolute',
          width: '820px',
          height: '820px',
          right: '-160px',
          top: '-180px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255, 150, 40, 0.45), rgba(255, 106, 26, 0.15) 45%, rgba(255, 106, 26, 0) 70%)',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: '760px',
          height: '760px',
          left: '-240px',
          bottom: '-340px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(47, 140, 255, 0.4), rgba(47, 140, 255, 0.12) 45%, rgba(47, 140, 255, 0) 70%)',
          pointerEvents: 'none'
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: '520px',
          height: '520px',
          right: '22%',
          bottom: '-300px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255, 210, 60, 0.35), rgba(255, 210, 60, 0) 68%)',
          pointerEvents: 'none'
        }}
      />

      {/* Decorative dot matrix pattern */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'radial-gradient(rgba(14, 26, 51, 0.08) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent)',
          maskImage: 'linear-gradient(180deg, transparent, #000 30%, #000 70%, transparent)',
          pointerEvents: 'none'
        }}
      />

      <div
        className="tta-container"
        style={{
          position: 'relative',
          width: '100%',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 'clamp(20px, 3vw, 32px)'
        }}
      >
        {/* Full 16:5 Website Cover Banner (uncropped on both desktop and mobile) */}
        <div
          style={{
            width: '100%',
            borderRadius: 'clamp(16px, 2.2vw, 28px)',
            overflow: 'hidden',
            boxShadow: '0 24px 52px -24px rgba(14, 26, 51, 0.38)',
            border: '1px solid rgba(255, 255, 255, 0.85)',
            background: '#CFE9FF',
            animation: 'ttaFadeUp 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) forwards'
          }}
        >
          <img
            src="/assets/website-cover.webp"
            alt="Thailand Teaching Academy Award 2027 ครั้งที่ 13"
            width="2560"
            height="800"
            style={{
              display: 'block',
              width: '100%',
              height: 'auto',
              aspectRatio: '16 / 5',
              objectFit: 'contain'
            }}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 'clamp(24px, 3.5vw, 44px)',
            alignItems: 'center'
          }}
        >
          {/* Left Column: Headlines and CTAs */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              animation: 'ttaFadeUp 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) forwards'
            }}
          >
            {/* Main Title */}
            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(2rem, 4.2vw, 3.25rem)',
                lineHeight: 1.12,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: 'var(--color-ink-900)'
              }}
            >
              Thailand Teaching Academy Award{' '}
              <span
                style={{
                  background: 'linear-gradient(100deg, #FFB21E, #FF6A1A 50%, #FF4D1A)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                  display: 'inline-block'
                }}
              >
                2027
              </span>
            </h1>

            {/* Subtitle */}
            <p
              style={{
                margin: 0,
                fontSize: 'clamp(1rem, 1.75vw, 1.25rem)',
                lineHeight: 1.55,
                fontWeight: 400,
                color: 'var(--color-ink-500)',
                maxWidth: '560px'
              }}
            >
              การแข่งขันทักษะทางวิชาการระดับประเทศ
              <br />
              ของเครือข่ายครุศาสตร์อุตสาหกรรม ครั้งที่ 13
            </p>

            {/* Action Buttons */}
            <div className="hero-ctas" style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', marginTop: '4px' }}>
              <button
                onClick={onOpenLogin}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  font: '600 17px var(--font-family-base)',
                  color: '#ffffff',
                  height: '52px',
                  padding: '0 28px',
                  borderRadius: '16px',
                  background: 'var(--gradient-primary)',
                  boxShadow: 'var(--shadow-primary)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-primary-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-primary)';
                }}
              >
                <span>เข้าสู่ระบบ</span>
                <span className="icon" aria-hidden="true" style={{ fontSize: '22px' }}>arrow_forward</span>
              </button>

              <button
                onClick={onShowResults}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '10px',
                  font: '600 17px var(--font-family-base)',
                  color: '#ffffff',
                  height: '52px',
                  padding: '0 28px',
                  borderRadius: '16px',
                  background: 'var(--gradient-blue)',
                  boxShadow: 'var(--shadow-blue)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-blue-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-blue)';
                }}
              >
                <span className="icon" aria-hidden="true" style={{ fontSize: '22px' }}>trophy</span>
                <span>สรุปผลรางวัล</span>
              </button>
            </div>
          </div>

          {/* Right Column: Event Highlights Card (Desktop) */}
          <div
            className="hero-visual"
            style={{
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center'
            }}
          >
            <div
              style={{
                width: '100%',
                maxWidth: '520px',
                padding: '24px 28px',
                borderRadius: '24px',
                background: 'rgba(255, 255, 255, 0.86)',
                border: '1px solid rgba(225, 230, 239, 0.9)',
                boxShadow: '0 20px 44px -24px rgba(14, 26, 51, 0.25)',
                backdropFilter: 'blur(12px)',
                WebkitBackdropFilter: 'blur(12px)',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '16px',
                textAlign: 'center'
              }}
            >
              <div>
                <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--color-primary)', lineHeight: 1.1 }}>10</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-ink-500)', marginTop: '4px' }}>สถาบันเครือข่าย</div>
              </div>
              <div style={{ borderLeft: '1px solid var(--color-border-subtle)', borderRight: '1px solid var(--color-border-subtle)', padding: '0 8px' }}>
                <div style={{ fontSize: '28px', fontWeight: 800, color: 'var(--color-blue)', lineHeight: 1.1 }}>17</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-ink-500)', marginTop: '4px' }}>รายการแข่งขัน</div>
              </div>
              <div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--color-ink-900)', lineHeight: 1.25 }}>6–8 ก.พ.</div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--color-ink-500)', marginTop: '4px' }}>2027 · มจธ.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
