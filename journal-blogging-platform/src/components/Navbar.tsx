import { Search, PenSquare, Sun, Moon, ChevronDown, LogOut, User, ShieldCheck, Newspaper } from 'lucide-react';
import { User as UserType } from '../types';
import { useState } from 'react';

interface NavbarProps {
  currentUser: UserType | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeCategory: string | null;
  setActiveCategory: (cat: string | null) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
  onNavigate: (view: string, arg?: string) => void;
}

export default function Navbar({
  currentUser,
  searchQuery,
  setSearchQuery,
  activeCategory,
  setActiveCategory,
  darkMode,
  setDarkMode,
  onOpenAuth,
  onLogout,
  onNavigate,
}: NavbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const categories = ['Technology', 'Design', 'Software Engineering', 'Wellness', 'Productivity', 'Business'];

  const toggleDarkMode = () => {
    const nextVal = !darkMode;
    setDarkMode(nextVal);
    if (nextVal) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const handleLogoClick = () => {
    setSearchQuery('');
    setActiveCategory(null);
    onNavigate('feed');
  };

  return (
    <nav id="header-navbar" className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-105 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo */}
          <div className="flex items-center gap-6 shrink-0">
            <button
              onClick={handleLogoClick}
              id="brand-logo-btn"
              className="flex items-center gap-2.5 font-serif text-2xl font-bold tracking-tight text-slate-900 dark:text-white select-none cursor-pointer"
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-sans text-lg font-black italic">
                J
              </span>
              <span className="hidden sm:inline font-black tracking-normal">Journal</span>
            </button>

            {/* Search Input */}
            <div className="relative max-w-xs hidden md:block">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                <Search size={16} />
              </span>
              <input
                type="text"
                id="navbar-search-input"
                placeholder="Search articles, tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 text-xs rounded-full bg-slate-50 border border-slate-200 dark:bg-slate-950 dark:border-slate-850 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-500 focus:bg-white dark:focus:bg-slate-900 transition-all placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Right Action Items */}
          <div className="flex items-center gap-4">
            
            {/* Search toggled for mobile screen */}
            <div className="relative max-w-[140px] md:hidden">
              <input
                type="text"
                id="navbar-search-mobile"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-2 py-1 text-[11px] rounded-full bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-500 border-none placeholder:text-slate-400"
              />
            </div>

            {/* Write Button */}
            <button
              onClick={() => currentUser ? onNavigate('write') : onOpenAuth()}
              id="nav-write-btn"
              className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-355 hover:text-emerald-650 dark:hover:text-emerald-450 transition-colors pointer-events-auto cursor-pointer"
            >
              <PenSquare size={16} />
              <span className="hidden sm:inline">Write</span>
            </button>

            {/* Dark Mode Swapper */}
            <button
              onClick={toggleDarkMode}
              id="theme-toggle-btn"
              className="p-1.5 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 rounded-full transition-colors cursor-pointer"
              title={darkMode ? 'Switch to Light Mode' : 'Switch To Dark Mode'}
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            {/* User Session Handler */}
            {currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  id="profile-dropdown-trigger"
                  className="flex items-center gap-1 cursor-pointer focus:outline-hidden"
                >
                  <img
                    referrerPolicy="no-referrer"
                    src={currentUser.avatar}
                    alt={currentUser.displayName}
                    className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-800 object-cover"
                  />
                  <ChevronDown size={14} className="text-slate-400" />
                </button>

                {dropdownOpen && (
                  <div id="profile-dropdown-menu" className="absolute right-0 mt-2 w-52 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-xl z-50 py-1 font-sans text-sm animate-fade-in divide-y divide-slate-100 dark:divide-slate-800">
                    <div className="px-4 py-2.5">
                      <p className="font-semibold text-slate-800 dark:text-gray-150 truncate">{currentUser.displayName}</p>
                      <p className="text-xs text-slate-400 dark:text-slate-500 truncate">@{currentUser.username}</p>
                    </div>

                    <div className="py-1">
                      <button
                        onClick={() => { setDropdownOpen(false); onNavigate('profile', currentUser.id); }}
                        id="menu-btn-profile"
                        className="w-full text-left px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <User size={15} />
                        My Profile
                      </button>
                      <button
                        onClick={() => { setDropdownOpen(false); onNavigate('my-stories'); }}
                        id="menu-btn-stories"
                        className="w-full text-left px-4 py-2 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Newspaper size={15} />
                        My Stories & Drafts
                      </button>
                    </div>

                    {currentUser.role === 'admin' && (
                      <div className="py-1">
                        <button
                          onClick={() => { setDropdownOpen(false); onNavigate('admin'); }}
                          id="menu-btn-admin"
                          className="w-full text-left px-4 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-955/20 transition-colors flex items-center gap-2 font-medium cursor-pointer"
                        >
                          <ShieldCheck size={15} />
                          Admin Panel
                        </button>
                      </div>
                    )}

                    <div className="py-1">
                      <button
                        onClick={() => { setDropdownOpen(false); onLogout(); }}
                        id="menu-btn-logout"
                        className="w-full text-left px-4 py-2 text-slate-550 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-red-650 transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <LogOut size={15} />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                id="nav-signin-btn"
                className="py-1.5 px-4 text-xs font-semibold rounded-full bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 transition-all shadow-sm cursor-pointer"
              >
                Sign In
              </button>
            )}

          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto py-2.5 border-t border-slate-100 dark:border-slate-800 no-scrollbar select-none text-xs">
          <button
            onClick={() => setActiveCategory(null)}
            className={`px-3 py-1 rounded-full whitespace-nowrap transition-all duration-150 shrink-0 font-medium cursor-pointer ${
              activeCategory === null
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100/50 dark:bg-slate-850'
            }`}
          >
            All Stories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1 rounded-full whitespace-nowrap transition-all duration-150 shrink-0 font-medium cursor-pointer ${
                activeCategory === cat
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'text-slate-550 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100/50 dark:bg-slate-850'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

      </div>
    </nav>
  );
}
