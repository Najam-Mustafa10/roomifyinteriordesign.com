import React, { useState } from 'react';
import { Bell, ChevronDown, Heart, LayoutDashboard, LogOut, Menu, Settings, X } from 'lucide-react';
import { useRoomify } from '../../context/RoomifyContext';

export const Navbar: React.FC = () => {
  const { route, navigate, user, logout, openAuthModal, workspace, favoriteIds } = useRoomify();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const unreadCount = workspace.notifications.filter((n) => !n.read).length;

  const isActive = (page: string) => route.page === page;

  const handleNav = (next: Parameters<typeof navigate>[0]) => {
    navigate(next);
    setMobileOpen(false);
    setDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FBF7EF]/95 backdrop-blur-md border-b border-[#12372A]/12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleNav({ page: 'home' });
          }}
          className="font-display text-2xl font-bold tracking-tight text-[#12372A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#C6A66B] rounded"
        >
          Roomify
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#222222]/80" aria-label="Main navigation">
          {[
            { label: 'Designs', target: { page: 'designs' } as const, active: isActive('designs') || isActive('design-details') },
            { label: 'Categories', target: { page: 'categories' } as const, active: isActive('categories') },
            { label: 'Designers', target: { page: 'designers' } as const, active: isActive('designers') || isActive('designer-profile') },
            { label: 'AI Assistant', target: { page: 'ai-assistant' } as const, active: isActive('ai-assistant') },
            { label: 'Contact', target: { page: 'contact' } as const, active: isActive('contact') },
          ].map((item) => (
            <a
              key={item.label}
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNav(item.target);
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 ${
                item.active
                  ? 'text-[#12372A] border-[#C6A66B] font-semibold'
                  : 'border-transparent hover:text-[#12372A] hover:border-[#12372A]/30'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Single primary action or authenticated profile dropdown */}
        <div className="flex items-center gap-3 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-[#FBF7EF] bg-[#12372A] rounded-lg hover:bg-[#436850] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen((o) => !o)}
                aria-expanded={dropdownOpen}
                aria-label="Open account menu"
                className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-[#12372A]/15 bg-white text-sm font-medium text-[#12372A] hover:border-[#C6A66B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-md bg-[#12372A] text-[#FBF7EF] text-xs font-semibold flex items-center justify-center">
                  {user.avatarInitials}
                </span>
                <span className="max-w-[120px] truncate">{user.name.split(' ')[0]}</span>
                {unreadCount > 0 && (
                  <span className="text-xs font-semibold text-[#C6A66B] tabular-nums">
                    ({unreadCount})
                  </span>
                )}
                <ChevronDown className="w-4 h-4 text-[#436850]" aria-hidden="true" />
              </button>

              {dropdownOpen && (
                <div
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-[#12372A]/12 shadow-lg py-1.5 z-50"
                  role="menu"
                >
                  <div className="px-4 py-2 border-b border-[#12372A]/10">
                    <p className="text-xs font-semibold text-[#12372A] truncate">{user.name}</p>
                    <p className="text-xs text-[#222222]/60 capitalize">{user.role} Account</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNav({ page: 'dashboard', tab: 'overview' })}
                    className="w-full px-4 py-2 text-left text-sm text-[#222222] hover:bg-[#FBF7EF] flex items-center gap-2.5 cursor-pointer"
                    role="menuitem"
                  >
                    <LayoutDashboard className="w-4 h-4 text-[#436850]" aria-hidden="true" />
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav({ page: 'dashboard', tab: 'projects' })}
                    className="w-full px-4 py-2 text-left text-sm text-[#222222] hover:bg-[#FBF7EF] flex items-center gap-2.5 cursor-pointer"
                    role="menuitem"
                  >
                    <Bell className="w-4 h-4 text-[#436850]" aria-hidden="true" />
                    My Projects
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav({ page: 'favorites' })}
                    className="w-full px-4 py-2 text-left text-sm text-[#222222] hover:bg-[#FBF7EF] flex items-center justify-between cursor-pointer"
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2.5">
                      <Heart className="w-4 h-4 text-[#436850]" aria-hidden="true" />
                      Saved Designs
                    </span>
                    <span className="text-xs text-[#436850] tabular-nums">{favoriteIds.length}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNav({ page: 'dashboard', tab: 'settings' })}
                    className="w-full px-4 py-2 text-left text-sm text-[#222222] hover:bg-[#FBF7EF] flex items-center gap-2.5 cursor-pointer"
                    role="menuitem"
                  >
                    <Settings className="w-4 h-4 text-[#436850]" aria-hidden="true" />
                    Settings
                  </button>
                  <div className="my-1 border-t border-[#12372A]/10" />
                  <button
                    type="button"
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer"
                    role="menuitem"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-lg border border-[#12372A]/15 text-[#12372A] hover:bg-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#FBF7EF] border-t border-[#12372A]/10 px-4 py-4 space-y-2">
          {[
            { label: 'Home', target: { page: 'home' } as const },
            { label: 'Interior Designs', target: { page: 'designs' } as const },
            { label: 'Categories', target: { page: 'categories' } as const },
            { label: 'Hire Designer', target: { page: 'designers' } as const },
            { label: 'AI Assistant', target: { page: 'ai-assistant' } as const },
            { label: 'Favorites', target: { page: 'favorites' } as const },
            { label: 'About Us', target: { page: 'about' } as const },
            { label: 'Contact Us', target: { page: 'contact' } as const },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNav(item.target)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#12372A] hover:bg-white cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          {!user ? (
            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal('login');
                }}
                className="flex-1 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-medium cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAuthModal('register');
                }}
                className="flex-1 py-2.5 rounded-lg border border-[#12372A] text-[#12372A] text-sm font-medium cursor-pointer"
              >
                Register
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-[#12372A]/10 flex gap-2">
              <button
                type="button"
                onClick={() => handleNav({ page: 'dashboard', tab: 'overview' })}
                className="flex-1 py-2.5 rounded-lg bg-[#12372A] text-[#FBF7EF] text-sm font-medium cursor-pointer"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  logout();
                }}
                className="px-4 py-2.5 rounded-lg border border-red-300 text-red-700 text-sm font-medium cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
