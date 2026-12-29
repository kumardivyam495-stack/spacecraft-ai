import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppView, UserProfile } from '../types/spacecraft';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  userEmail: string | null;
  profile: UserProfile | null;
  onOpenAuth: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'landing', label: 'Home' },
  { id: 'studio', label: 'Design Studio' },
  { id: 'styles', label: 'Explore Styles' },
  { id: 'projects', label: 'My Projects' },
];

export function Navbar({
  activeView,
  onNavigate,
  userEmail,
  profile,
  onOpenAuth,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const userLabel = userEmail
    ? (profile?.displayName || userEmail.split('@')[0]).slice(0, 14)
    : 'Sign In';

  return (
    <header className="sticky top-0 z-40 bg-[#F7F5F0] border-b border-[#DDD3C4]/90">
      <div className="max-w-[1320px] mx-auto px-6 md:px-12 h-[72px] md:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => handleNav('landing')}
          className="font-editorial text-[21px] md:text-[23px] font-medium tracking-[-0.01em] text-[#20221F] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#747D64]"
        >
          SpaceCraft AI
        </button>

        {/* Zone 2: 4 clean single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-9 text-[13px] font-medium tracking-[0.01em]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id || (activeView === 'results' && item.id === 'studio');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#747D64] ${
                  isActive
                    ? 'text-[#20221F] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-px after:bg-[#20221F]'
                    : 'text-[#5A5E56] hover:text-[#20221F]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAuth}
            className={`hidden md:inline-flex items-center px-5 py-2.5 text-[13px] font-medium tracking-[0.01em] whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#747D64] ${
              userEmail
                ? 'border border-[#20221F]/80 text-[#20221F] hover:bg-[#EAE4D9]'
                : 'bg-[#20221F] text-[#F7F5F0] hover:bg-[#5B634E]'
            }`}
          >
            {userLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#20221F] hover:bg-[#EAE4D9] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#DDD3C4] bg-[#F7F5F0] px-6 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id || (activeView === 'results' && item.id === 'studio');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`block w-full text-left py-3 text-base font-medium border-b border-[#DDD3C4]/60 ${
                  isActive ? 'text-[#20221F]' : 'text-[#4B4F48]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAuth();
            }}
            className="mt-4 w-full py-3 bg-[#20221F] text-[#F7F5F0] text-sm font-medium"
          >
            {userEmail ? `Account · ${userLabel}` : 'Sign In'}
          </button>
        </div>
      )}
    </header>
  );
}
