import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, BookOpen, Menu } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { apiRequest, setAuthToken, setUnauthorizedHandler } from './api/client.ts';
import { ChapterDrawer } from './components/ChapterDrawer.tsx';
import { LoginView } from './components/LoginView.tsx';
import { RandomMeModal } from './components/RandomMeModal.tsx';
import { AboutPage } from './pages/AboutPage.tsx';
import { AchievementsPage } from './pages/AchievementsPage.tsx';
import { BucketListPage } from './pages/BucketListPage.tsx';
import { EducationPage } from './pages/EducationPage.tsx';
import { FaithPage } from './pages/FaithPage.tsx';
import { FavouritesPage } from './pages/FavouritesPage.tsx';
import { GoalsPage } from './pages/GoalsPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { JournalPage } from './pages/JournalPage.tsx';
import { LettersPage } from './pages/LettersPage.tsx';
import { MemoriesPage } from './pages/MemoriesPage.tsx';
import { MyLovePage } from './pages/MyLovePage.tsx';
import { WishesPage } from './pages/WishesPage.tsx';
import type { AuthUser, PageId } from './types.ts';

const TOP_NAV_LINKS: Array<{ id: PageId; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'bucketlist', label: 'Bucket List' },
  { id: 'memories', label: 'Memories' },
  { id: 'journal', label: 'Journal' },
];

export default function App() {
  const [authStatus, setAuthStatus] = useState<{
    checked: boolean;
    userCount: number;
    hasEnvPassword: boolean;
  }>({ checked: false, userCount: 0, hasEnvPassword: false });

  const [user, setUser] = useState<AuthUser | null>(null);
  const [activePage, setActivePage] = useState<PageId>('home');
  const [pageHistory, setPageHistory] = useState<PageId[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [randomOpen, setRandomOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const refreshAuthStatus = useCallback(() => {
    apiRequest<{ userCount: number; hasEnvPassword: boolean }>('/api/auth/status')
      .then((res) => {
        setAuthStatus({
          checked: true,
          userCount: res.userCount ?? 0,
          hasEnvPassword: res.hasEnvPassword,
        });
      })
      .catch(() => {
        setAuthStatus({ checked: true, userCount: 0, hasEnvPassword: false });
      });
  }, []);

  useEffect(() => {
    refreshAuthStatus();
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setUser(null);
      showToast('Your session ended. Please unlock your scrapbook again.', 'error');
    });
  }, [refreshAuthStatus, showToast]);

  const handleNavigate = (page: PageId) => {
    if (page !== activePage) {
      setPageHistory((prev) => [...prev.slice(-15), activePage]);
      setActivePage(page);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoBack = () => {
    setPageHistory((prev) => {
      if (prev.length === 0) {
        setActivePage('home');
        return [];
      }
      const next = [...prev];
      const previousPage = next.pop() || 'home';
      setActivePage(previousPage);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore logout network edge errors
    }
    setAuthToken(null);
    setUser(null);
    setPageHistory([]);
    setActivePage('home');
    refreshAuthStatus();
  };

  if (!authStatus.checked) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="font-display italic text-2xl text-cocoa">Opening scrapbook...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginView
        userCount={authStatus.userCount}
        hasEnvPassword={authStatus.hasEnvPassword}
        onAuthenticated={(u) => {
          setUser(u);
          setPageHistory([]);
          setActivePage('home');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col paper-grain">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur-md border-b border-sand">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-2xl font-semibold tracking-wide text-espresso whitespace-nowrap shrink-0 cursor-pointer hover:text-rose-deep transition-colors"
          >
            WORLD OF ME
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {TOP_NAV_LINKS.map((link) => {
              const active = activePage === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNavigate(link.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                    active
                      ? 'text-espresso border-rose'
                      : 'text-cocoa border-transparent hover:text-espresso hover:border-sand'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-sand text-xs font-medium text-espresso btn-3d-cream whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4 text-rose-deep md:hidden" />
              <BookOpen className="w-4 h-4 text-rose-deep hidden md:block" />
              <span>All Chapters</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {activePage !== 'home' && (
          <div className="mb-5">
            <button
              type="button"
              onClick={handleGoBack}
              aria-label="Go back"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-sand text-xs font-medium text-espresso btn-3d-cream cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 text-rose-deep" />
              <span>{pageHistory.length > 0 && pageHistory[pageHistory.length - 1] !== 'home' ? 'Back' : 'Back to Home'}</span>
            </button>
          </div>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
          >
            {activePage === 'home' && (
              <HomePage
                onNavigate={handleNavigate}
                onRandomMe={() => setRandomOpen(true)}
                onToast={showToast}
              />
            )}
            {activePage === 'about' && <AboutPage onToast={showToast} />}
            {activePage === 'education' && <EducationPage onToast={showToast} />}
            {activePage === 'favourites' && <FavouritesPage onToast={showToast} />}
            {activePage === 'goals' && <GoalsPage onToast={showToast} />}
            {activePage === 'bucketlist' && <BucketListPage onToast={showToast} />}
            {activePage === 'memories' && <MemoriesPage onToast={showToast} />}
            {activePage === 'faith' && <FaithPage onToast={showToast} />}
            {activePage === 'letters' && <LettersPage onToast={showToast} />}
            {activePage === 'wishes' && <WishesPage onToast={showToast} />}
            {activePage === 'journal' && <JournalPage onToast={showToast} />}
            {activePage === 'achievements' && <AchievementsPage onToast={showToast} />}
            {activePage === 'mylove' && <MyLovePage onToast={showToast} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="border-t border-sand bg-ivory/70 py-8 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-cocoa">
          <p className="font-display italic text-lg text-espresso">Made with love, by me ♡</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setRandomOpen(true)}
              className="hover:text-rose-deep transition-colors cursor-pointer"
            >
              Randomly discover me ♡
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="hover:text-rose-deep transition-colors cursor-pointer"
            >
              Lock &amp; Sign Out
            </button>
          </div>
        </div>
      </footer>

      {/* Slide-over Chapter Index & Random Me */}
      <ChapterDrawer
        open={drawerOpen}
        activePage={activePage}
        userName={user.display_name || user.username}
        onNavigate={handleNavigate}
        onRandomMe={() => setRandomOpen(true)}
        onLogout={handleLogout}
        onClose={() => setDrawerOpen(false)}
      />

      <RandomMeModal open={randomOpen} onClose={() => setRandomOpen(false)} />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-lg text-xs font-medium ${
            toast.type === 'error'
              ? 'bg-blush border-rose text-espresso'
              : 'bg-ivory border-sand text-espresso'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
