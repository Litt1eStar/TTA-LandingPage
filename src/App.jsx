import React, { Suspense, lazy, useState } from 'react';
import Navbar from './components/Navbar';
import IntroSplash from './components/IntroSplash';
import Hero from './components/Hero';
import BannerSlider from './components/BannerSlider';
import Topics from './components/Topics';
import Schedule from './components/Schedule';
import Venues from './components/Venues';
import Universities from './components/Universities';
import Toast from './components/Toast';
import Footer from './components/Footer';
import BackToTop from './components/BackToTop';
import useReveal from './hooks/useReveal';
import { showSections } from './data/sectionsData';
import { scheduleSteps } from './data/scheduleData';

// The last schedule step is the awards ceremony
const awardsStep = scheduleSteps[scheduleSteps.length - 1];

// Lazy-load the heavy detail modal and conditionally hidden sections so they don't bloat the initial JS bundle
const TopicModal = lazy(() => import('./components/TopicModal'));
const Stats = lazy(() => import('./components/Stats'));
const StatsTable = lazy(() => import('./components/StatsTable'));
const NewsDownloads = lazy(() => import('./components/NewsDownloads'));
const Sponsors = lazy(() => import('./components/Sponsors'));

const PORTAL_URL = 'https://tta2027.kmutt.ac.th/portal/';
const SPLASH_SEEN_KEY = 'tta-splash-seen';

// The intro splash plays once per browser session, and never for viewers who prefer less motion.
// Storage can throw (private mode, blocked site data); then the splash simply plays.
function shouldShowSplash() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return sessionStorage.getItem(SPLASH_SEEN_KEY) !== '1';
  } catch {
    return true;
  }
}

function markSplashSeen() {
  try {
    sessionStorage.setItem(SPLASH_SEEN_KEY, '1');
  } catch {
    // Not remembered; the splash will play again next time, which is harmless
  }
}

export default function App() {
  const [showSplash, setShowSplash] = useState(shouldShowSplash);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  useReveal();
  const [toastTimer, setToastTimer] = useState(null);

  const showToast = (msg) => {
    if (toastTimer) clearTimeout(toastTimer);
    setToastMessage(msg);
    const timer = setTimeout(() => {
      setToastMessage('');
    }, 3000);
    setToastTimer(timer);
  };

  const handleOpenLogin = () => {
    window.open(PORTAL_URL, '_blank', 'noopener');
  };

  const handleSelectTopic = (topic) => {
    setSelectedTopic(topic);
  };

  const handleCloseTopic = () => {
    setSelectedTopic(null);
  };

  const handleShowResults = () => {
    showToast(`ประกาศผลและมอบรางวัล ${awardsStep.date}`);
  };

  const handleOpenNews = (newsItem) => {
    if (newsItem.downloadUrl && newsItem.downloadUrl !== '#') {
      showToast(`กำลังดาวน์โหลด "${newsItem.title}"`);
      window.open(newsItem.downloadUrl, '_blank');
    } else {
      showToast(`"${newsItem.title}" เร็ว ๆ นี้ (Coming soon)`);
    }
  };

  return (
    <div style={{ position: 'relative', overflowX: 'hidden', minHeight: '100vh', backgroundColor: '#ffffff' }}>
      <a href="#main" className="skip-link">
        ข้ามไปยังเนื้อหาหลัก
      </a>

      {/* Intro Reveal Animation on First Load */}
      {showSplash && (
        <IntroSplash
          onComplete={() => {
            markSplashSeen();
            setShowSplash(false);
          }}
        />
      )}

      {/* Dual Mode Navbar */}
      <Navbar onOpenLogin={handleOpenLogin} />

      {/* Main Content Sections */}
      <main id="main" tabIndex={-1}>
        <Hero onOpenLogin={handleOpenLogin} onShowResults={handleShowResults} />
        <BannerSlider />
        <Suspense fallback={null}>
          {showSections.stats && <Stats />}
          {showSections.statsTable && <StatsTable />}
        </Suspense>
        <Topics onSelectTopic={handleSelectTopic} />
        <Schedule />
        <Venues />
        <Suspense fallback={null}>
          {showSections.news && <NewsDownloads onOpenNews={handleOpenNews} />}
        </Suspense>
        <Universities />
        <Suspense fallback={null}>
          {showSections.sponsors && <Sponsors />}
        </Suspense>
      </main>

      {/* Footer */}
      <Footer />

      {/* Topic Detail Modal */}
      {selectedTopic && (
        <Suspense fallback={null}>
          <TopicModal
            topic={selectedTopic}
            onClose={handleCloseTopic}
            onToast={showToast}
          />
        </Suspense>
      )}

      <BackToTop />

      {/* Toast Feedback Notification */}
      <Toast message={toastMessage} onClose={() => setToastMessage('')} />
    </div>
  );
}
