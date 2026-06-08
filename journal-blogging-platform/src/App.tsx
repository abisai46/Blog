import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Flame, Sparkles, UserCheck, BookOpen, AlertCircle, RefreshCw, Layers, User as UserIcon } from 'lucide-react';
import api from './lib/api';
import { User, Article } from './types';

// Component view sheets imports
import Navbar from './components/Navbar';
import AuthModal from './components/AuthModal';
import FeedArticleCard from './components/FeedArticleCard';
import RichTextEditor from './components/RichTextEditor';
import ArticleDetail from './components/ArticleDetail';
import ProfileView from './components/ProfileView';
import DashboardView from './components/DashboardView';
import NewsletterBox from './components/NewsletterBox';

export default function App() {
  // Global States
  const [currentUser, setCurrentUser] = useState<User | null>(api.getSavedUser());
  const [activeView, setActiveView] = useState<string>('feed'); // 'feed' | 'article' | 'write' | 'profile' | 'admin' | 'my-stories'
  const [selectedArticleSlug, setSelectedArticleSlug] = useState<string | null>(null);
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);

  // Search & Categories filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  // Theme & Modals
  const [darkMode, setDarkMode] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [globalError, setGlobalError] = useState('');

  // Articles Lists data
  const [articles, setArticles] = useState<Article[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(false);

  // Check saved tokens on refresh boot
  useEffect(() => {
    async function checkToken() {
      const token = api.getToken();
      if (token) {
        try {
          const res = await api.getCurrentUser();
          setCurrentUser(res.user);
        } catch {
          // Token is dead or expired
          api.clearSession();
          setCurrentUser(null);
        }
      }
    }
    checkToken();

    // Load initial HTML light/dark configurations
    if (document.documentElement.classList.contains('dark')) {
      setDarkMode(true);
    }
  }, []);

  // Sync Feed Published Articles
  const syncArticlesFeed = async () => {
    setLoadingFeed(true);
    setGlobalError('');
    try {
      const list = await api.getArticles({
        search: searchQuery || undefined,
        category: activeCategory || undefined,
      });
      setArticles(list);
    } catch (err: any) {
      setGlobalError(err.message || 'Could not connect to back-end blog microservice.');
    } finally {
      setLoadingFeed(false);
    }
  };

  useEffect(() => {
    syncArticlesFeed();
  }, [searchQuery, activeCategory, activeView]);

  const handleLogout = () => {
    api.clearSession();
    setCurrentUser(null);
    setActiveView('feed');
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setAuthModalOpen(false);
  };

  // Safe global like handler
  const handleLike = async (e: React.MouseEvent | null, articleId: string) => {
    if (e) e.stopPropagation();
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    try {
      const res = await api.toggleLike(articleId);
      // Synchronize in local feeds list
      setArticles(prev =>
        prev.map(a =>
          a.id === articleId
            ? {
                ...a,
                likes: res.liked ? [...a.likes, currentUser.id] : a.likes.filter(id => id !== currentUser.id)
              }
            : a
        )
      );

      // Re-fetch current user context for bookmark triggers
      const freshMe = await api.getCurrentUser();
      setCurrentUser(freshMe.user);
    } catch {
      // Ignored
    }
  };

  // Detail view specific clap trigger
  const handleLikeOnDetail = async (slug: string) => {
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }
    const found = articles.find(a => a.slug === slug);
    if (found) {
      await handleLike(null, found.id);
    }
  };

  // Safe global bookmark handler
  const handleBookmark = async (e: React.MouseEvent, articleId: string) => {
    e.stopPropagation();
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    try {
      const res = await api.toggleBookmark(articleId);
      const updatedUser = {
        ...currentUser,
        bookmarks: res.bookmarked
          ? [...currentUser.bookmarks, articleId]
          : currentUser.bookmarks.filter(id => id !== articleId)
      };
      setCurrentUser(updatedUser);
      localStorage.setItem('medium_session_user', JSON.stringify(updatedUser));
    } catch {
      // Ignored
    }
  };

  // Safe global author follow handler
  const handleFollow = async (e: React.MouseEvent | null, targetAuthorId: string) => {
    if (e) e.stopPropagation();
    if (!currentUser) {
      setAuthModalOpen(true);
      return;
    }

    try {
      const res = await api.toggleFollow(targetAuthorId);
      const updatedUser = {
        ...currentUser,
        following: res.followed
          ? [...currentUser.following, targetAuthorId]
          : currentUser.following.filter(id => id !== targetAuthorId)
      };
      setCurrentUser(updatedUser);
      localStorage.setItem('medium_session_user', JSON.stringify(updatedUser));

      // Cascade update elements on page
      syncArticlesFeed();
    } catch {
      // Ignored
    }
  };

  // Navigation controller helper
  const handleNavigate = (view: string, arg?: string) => {
    setEditingArticleId(null);
    setSelectedArticleSlug(null);
    
    if (view === 'article' && arg) {
      setSelectedArticleSlug(arg);
    } else if (view === 'profile' && arg) {
      // Simply pass username/ID to load profile details
      setSelectedArticleSlug(arg);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sort trending articles based on views / claps count
  const trendingStories = [...articles]
    .sort((a, b) => ((b.viewsCount || 0) + b.likes.length * 3) - ((a.viewsCount || 0) + a.likes.length * 3))
    .slice(0, 4);

  // Suggested Authors list
  const suggestedAuthors = [
    { name: 'Sarah Jenkins', role: 'Cognitive Science Blogger', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150', id: 'u1' },
    { name: 'Alex Rivera', role: 'Fullstack Software Architect', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150', id: 'u2' },
    { name: 'Maya Lin', role: 'Aesthetics Principal Consultant', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150', id: 'u-preset-maya' }
  ].filter(auth => !currentUser || currentUser.id !== auth.id);

  // Keyboard Shortcuts Hook
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isEditable = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.hasAttribute('contenteditable') ||
        (activeEl as HTMLElement).isContentEditable
      );

      if (isEditable) {
        if (e.key === 'Escape') {
          (activeEl as HTMLElement).blur();
        }
        return;
      }

      // '/' to focus search field
      if (e.key === '/') {
        const searchInput = document.getElementById('navbar-search-input') || document.getElementById('navbar-search-mobile');
        if (searchInput) {
          e.preventDefault();
          (searchInput as HTMLInputElement).focus();
          (searchInput as HTMLInputElement).select();
        }
      }

      // 'w' to Write a Story
      if (e.key.toLowerCase() === 'w') {
        e.preventDefault();
        if (currentUser) {
          handleNavigate('write');
        } else {
          setAuthModalOpen(true);
        }
      }

      // 'h' to Go Home / Feed screen
      if (e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setSearchQuery('');
        setActiveCategory(null);
        handleNavigate('feed');
      }

      // 'Escape' to return to Feed view
      if (e.key === 'Escape') {
        if (activeView !== 'feed') {
          e.preventDefault();
          handleNavigate('feed');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentUser, activeView]);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-900 text-slate-900 dark:text-gray-100 font-sans transition-colors duration-200">
      
      {/* Platform Wide Alert */}
      {globalError && (
        <div className="bg-rose-500 text-white font-medium text-xs py-2 px-4 flex items-center justify-center gap-2 select-none">
          <AlertCircle size={15} />
          <span>{globalError}</span>
        </div>
      )}

      {/* Header Sticky Navbar */}
      <Navbar
        currentUser={currentUser}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
        onNavigate={handleNavigate}
      />

      {/* Main Responsive Grid Layout */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Main Content Column */}
          <section className={`lg:col-span-8 ${activeView === 'write' || activeView === 'admin' ? 'lg:col-span-12' : ''}`}>
            <AnimatePresence mode="wait">
              
              {/* PRIMARY BULK STORIES FEED */}
              {activeView === 'feed' && (
                <motion.div
                  key="feed-panel"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  {/* JOURNAL BRANDING HERO - CRISP WHITE AESTHETIC */}
                  {!searchQuery && !activeCategory && (
                    <div className="mb-10 pb-8 border-b-2 border-slate-900 bg-white text-slate-900 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 dark:bg-slate-900 dark:text-white dark:border-white select-none">
                      <div className="space-y-4 max-w-xl text-left">
                        <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-mono tracking-widest font-black uppercase border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-850">
                          Official Publications
                        </span>
                        
                        <h1 className="font-serif text-5xl sm:text-6xl font-black tracking-tighter text-slate-950 dark:text-white">
                          Journal
                        </h1>
                        
                        <h2 className="font-sans text-xl sm:text-2xl font-semibold text-slate-800 dark:text-gray-250 leading-tight">
                          Human stories & ideas.
                        </h2>
                        
                        <p className="font-sans text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium max-w-lg leading-relaxed text-pretty">
                          Uncover premium articles on software engineering, functional aesthetics, startups, wellness, and developer productivity. Click <strong className="font-black text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 underline cursor-pointer" onClick={() => { setSearchQuery(''); setActiveCategory(null); handleNavigate('feed'); }}>"Journal"</strong> at any time to refresh the main stories feed instantly.
                        </p>

                        <div className="flex flex-wrap items-center gap-2.5 pt-2">
                          {!currentUser ? (
                            <button
                              onClick={() => setAuthModalOpen(true)}
                              className="py-1.5 px-4 font-bold text-xs bg-slate-950 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 rounded-full transition-all cursor-pointer shadow-xs select-none"
                            >
                              Explore Now
                            </button>
                          ) : (
                            <button
                              onClick={() => handleNavigate('write')}
                              className="py-1.5 px-4 font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white rounded-full transition-all cursor-pointer shadow-xs select-none"
                            >
                              Write a Story
                            </button>
                          )}
                          <button
                            onClick={() => { setSearchQuery(''); setActiveCategory('Wellness'); handleNavigate('feed'); }}
                            className="py-1.5 px-4 font-bold text-xs bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-full transition-all cursor-pointer shadow-xs select-none"
                          >
                            Emma Mattress Collection
                          </button>
                          <button
                            onClick={() => { setSearchQuery(''); setActiveCategory(null); handleNavigate('feed'); }}
                            className="py-1.5 px-4 font-semibold text-xs border border-slate-300 hover:bg-slate-50 dark:border-slate-750 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300 rounded-full transition-all cursor-pointer select-none"
                          >
                            Synchronize Feed
                          </button>
                        </div>
                      </div>
                      
                      <div className="relative select-none shrink-0 w-28 h-28 sm:w-36 sm:h-36 flex items-center justify-center bg-slate-955 dark:bg-white text-white dark:text-slate-950 rounded-full font-serif font-black italic text-5xl sm:text-6xl shadow-xl transition-transform hover:scale-105 duration-200">
                        J
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-5 select-none text-xs">
                    <h2 className="font-serif text-lg font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                      <BookOpen size={16} className="text-emerald-600 dark:text-emerald-400" />
                      <span>{activeCategory ? `${activeCategory} Channel` : 'Live Publications'}</span>
                    </h2>

                    {searchQuery && (
                      <span className="font-mono text-slate-400">
                        Query results for "{searchQuery}"
                      </span>
                    )}
                  </div>

                  {loadingFeed ? (
                    <div className="py-20 text-center font-sans text-xs">
                      <RefreshCw className="animate-spin text-emerald-600 mx-auto mb-3" size={24} />
                      <p className="pulse">Querying database storage index...</p>
                    </div>
                  ) : articles.length === 0 ? (
                    <div className="p-16 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/40">
                      <Search className="mx-auto text-slate-300 dark:text-slate-700 mb-4" size={32} />
                      <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white mb-1">No articles found</h3>
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        We couldn't locate any matching publications. Try widening your search or picking another content category.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {articles.map((art) => (
                        <FeedArticleCard
                          key={art.id}
                          article={art}
                          currentUser={currentUser}
                          onLike={handleLike}
                          onBookmark={handleBookmark}
                          onFollow={handleFollow}
                          onClick={() => handleNavigate('article', art.slug)}
                        />
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* ARTICLE SPECIFIC DETAIL READING */}
              {activeView === 'article' && selectedArticleSlug && (
                <motion.div
                  key="detail-panel"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                >
                  <ArticleDetail
                    slug={selectedArticleSlug}
                    currentUser={currentUser}
                    onNavigateToAuthor={(id) => handleNavigate('profile', id)}
                    onNavigateToEdit={(id) => { setEditingArticleId(id); handleNavigate('write'); }}
                    onBack={() => handleNavigate('feed')}
                    onOpenAuth={() => setAuthModalOpen(true)}
                    onLike={handleLikeOnDetail}
                    onBookmark={(id) => handleBookmark({ stopPropagation: () => {} } as any, id)}
                    onFollow={(id) => handleFollow(null, id)}
                    allArticles={articles}
                    onNavigateToArticle={(slug) => handleNavigate('article', slug)}
                  />
                </motion.div>
              )}

              {/* RICH WRITE & EDIT WRAPPER */}
              {activeView === 'write' && (
                <motion.div
                  key="write-panel"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                >
                  <RichTextEditor
                    articleId={editingArticleId || undefined}
                    onClose={() => handleNavigate('feed')}
                    onSuccess={(slug) => handleNavigate('article', slug)}
                  />
                </motion.div>
              )}

              {/* AUTHOR SPECIFIC STORIES & DRAFTS CHANNELS */}
              {activeView === 'my-stories' && currentUser && (
                <motion.div
                  key="my-stories-panel"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                >
                  <ProfileView
                    authorIdOrUsername={currentUser.id}
                    currentUser={currentUser}
                    onUpdateCurrentUser={setCurrentUser}
                    onNavigateToArticle={(slug) => handleNavigate('article', slug)}
                    onOpenAuth={() => setAuthModalOpen(true)}
                    onLike={handleLike}
                    onBookmark={handleBookmark}
                    onFollow={handleFollow}
                  />
                </motion.div>
              )}

              {/* AUTHOR GENERIC PROFILES VIEW */}
              {activeView === 'profile' && (
                <motion.div
                  key="profile-panel"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.2 }}
                >
                  <ProfileView
                    authorIdOrUsername={activeView === 'profile' && selectedArticleSlug ? selectedArticleSlug : ''} // piggybacking the routing payload
                    currentUser={currentUser}
                    onUpdateCurrentUser={setCurrentUser}
                    onNavigateToArticle={(slug) => handleNavigate('article', slug)}
                    onOpenAuth={() => setAuthModalOpen(true)}
                    onLike={handleLike}
                    onBookmark={handleBookmark}
                    onFollow={handleFollow}
                  />
                </motion.div>
              )}

              {/* ADMIN CONTROL PANEL */}
              {activeView === 'admin' && currentUser?.role === 'admin' && (
                <motion.div
                  key="admin-panel"
                  initial={{ opacity: 0, scale: 0.99 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.2 }}
                >
                  <DashboardView
                    currentUser={currentUser}
                    onNavigateToArticle={(slug) => handleNavigate('article', slug)}
                  />
                </motion.div>
              )}

            </AnimatePresence>
          </section>

          {/* RIGHT SIDEBAR (Omitted on editing/dashboard writing grids) */}
          {activeView !== 'write' && activeView !== 'admin' && (
            <aside id="feed-sidebar" className="lg:col-span-4 space-y-8 sticky top-24 select-none text-left hidden lg:block border-l border-slate-100 dark:border-slate-800 pl-6 h-screen overflow-y-auto no-scrollbar font-sans text-xs">
              
              {/* ACTIVE USER SPOTLIGHT PANEL */}
              <div className="p-5 rounded-2xl bg-white border border-slate-950 text-slate-900 dark:bg-slate-950 dark:text-white dark:border-white shadow-xs">
                <h3 className="font-serif text-[11px] font-black uppercase tracking-wider text-slate-950 dark:text-white border-b pb-2 border-slate-150 dark:border-slate-850 mb-3 flex items-center gap-1.5">
                  <UserIcon size={13} className="text-slate-700 dark:text-slate-300" />
                  <span>Your Journal Space</span>
                </h3>
                {currentUser ? (
                  <div className="space-y-4 font-sans text-xs">
                    <div className="flex items-center gap-3 text-left">
                      <img
                        referrerPolicy="no-referrer"
                        src={currentUser.avatar}
                        alt={currentUser.displayName}
                        className="w-10 h-10 rounded-full object-cover border-2 border-slate-950 dark:border-white shrink-0"
                      />
                      <div className="min-w-0">
                        <h4 className="font-extrabold text-slate-950 dark:text-white truncate text-xs">
                          {currentUser.displayName}
                        </h4>
                        <p className="text-[10px] text-slate-600 dark:text-slate-300 font-mono truncate">@{currentUser.username}</p>
                      </div>
                    </div>

                    {currentUser.bio && (
                      <p className="text-[10px] text-slate-700 dark:text-slate-200 font-semibold line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-900 p-2 rounded-lg italic">
                        "{currentUser.bio}"
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 text-center text-[10px] font-mono">
                      <div className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg">
                        <span className="block font-black text-slate-950 dark:text-white">{currentUser.bookmarks.length}</span>
                        <span className="text-slate-605 dark:text-slate-300 font-semibold">Saved</span>
                      </div>
                      <div className="p-2 border border-slate-200 dark:border-slate-800 rounded-lg">
                        <span className="block font-black text-slate-955 dark:text-white">{currentUser.following.length}</span>
                        <span className="text-slate-605 dark:text-slate-300 font-semibold">Following</span>
                      </div>
                    </div>

                    <div className="flex gap-2 font-semibold">
                      <button
                        onClick={() => handleNavigate('profile', currentUser.id)}
                        className="flex-1 py-1.5 px-2 text-center bg-slate-950 text-white dark:bg-white dark:text-slate-950 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors cursor-pointer text-[10px]"
                      >
                        Profile View
                      </button>
                      <button
                        onClick={() => handleNavigate('my-stories')}
                        className="flex-1 py-1.5 px-2 text-center border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 transition-all cursor-pointer text-[10px]"
                      >
                        My Stories
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-left font-sans text-xs space-y-3 pt-1">
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px] font-medium">
                      Access your interactive writing tools, draft portfolio, bookmarks, and subscribe to writers.
                    </p>
                    <button
                      onClick={() => setAuthModalOpen(true)}
                      className="w-full py-2 px-4 text-center bg-slate-950 hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100 text-white font-bold rounded-xl transition-all cursor-pointer text-xs shadow-xs"
                    >
                      Sign In to Session
                    </button>
                  </div>
                )}
              </div>

              {/* STAFF PICKS & TRENDING ON MEDIUM */}
              <div className="space-y-4">
                <div className="flex items-center gap-1 text-slate-850 dark:text-white">
                  <Flame size={15} className="text-orange-500 animate-pulse" />
                  <h3 className="font-serif text-sm font-black uppercase tracking-wider">
                    Staff & Readers Picks
                  </h3>
                </div>

                <div className="space-y-4 font-sans">
                  {trendingStories.map((art, index) => (
                    <div
                      key={art.id}
                      onClick={() => handleNavigate('article', art.slug)}
                      className="group flex gap-4 cursor-pointer text-left"
                    >
                      <span className="font-serif font-black text-2xl tracking-tight text-slate-200 dark:text-slate-750">
                        0{index + 1}
                      </span>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <img
                            src={art.authorAvatar}
                            alt={art.authorName}
                            className="w-4 h-4 rounded-full object-cover"
                          />
                          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300">
                            {art.authorName}
                          </span>
                        </div>
                        <h4 className="font-serif text-xs font-bold leading-snug text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-450 transition-colors">
                          {art.title}
                        </h4>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RECOMMENDED WRITERS TO FOLLOW */}
              <div className="space-y-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1 text-slate-800 dark:text-white">
                  <Sparkles size={15} className="text-amber-500 fill-amber-500" />
                  <h3 className="font-serif text-sm font-black uppercase tracking-wider">
                    Who to Follow
                  </h3>
                </div>

                <div className="space-y-3.5 font-sans">
                  {suggestedAuthors.map((auth) => {
                    const isF = currentUser && currentUser.following.includes(auth.id);
                    return (
                      <div key={auth.id} className="flex items-center justify-between gap-3 text-left">
                        <button
                          onClick={() => handleNavigate('profile', auth.id)}
                          className="flex items-center gap-2 cursor-pointer hover:opacity-85 text-left"
                        >
                          <img
                            src={auth.avatar}
                            alt={auth.name}
                            className="w-8 h-8 rounded-full object-cover border border-slate-100"
                          />
                          <div>
                            <h4 className="font-bold text-slate-800 dark:text-slate-200">
                              {auth.name}
                            </h4>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 line-clamp-1">{auth.role}</p>
                          </div>
                        </button>

                        <button
                          onClick={() => currentUser ? handleFollow(null, auth.id) : setAuthModalOpen(true)}
                          className={`py-1 px-3 rounded-full font-bold text-[10px] flex items-center gap-0.5 cursor-pointer ${
                            isF
                              ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                              : 'bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 border border-transparent dark:hover:bg-slate-100 text-white shadow-xs'
                          }`}
                        >
                          {isF ? (
                            <>
                              <UserCheck size={10} />
                              Following
                            </>
                          ) : (
                            'Follow'
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* KEYBOARD SHORTCUTS INFO */}
              <div className="space-y-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-850 dark:text-white">
                  <span className="px-1.5 py-0.5 bg-slate-150 dark:bg-slate-850 text-slate-700 dark:text-slate-300 font-mono text-[9px] border border-slate-200 dark:border-slate-750 font-bold rounded">⌨</span>
                  <h3 className="font-serif text-xs font-black uppercase tracking-wider">
                    Keyboard Shortcuts
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600 dark:text-gray-300 font-medium">
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-lg">
                    <span>Search</span>
                    <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono font-bold text-slate-700 dark:text-slate-200 shadow-xs">/</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-lg">
                    <span>Write post</span>
                    <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono font-bold text-slate-700 dark:text-slate-200 shadow-xs">W</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-lg">
                    <span>Back/Home</span>
                    <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono font-bold text-slate-700 dark:text-slate-200 shadow-xs">H</kbd>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-850 rounded-lg">
                    <span>Close/Exit</span>
                    <kbd className="px-1 py-0.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded font-mono font-bold text-slate-700 dark:text-slate-200 shadow-xs">Esc</kbd>
                  </div>
                </div>
              </div>

              {/* MINI FOOTER INFO */}
              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 dark:text-slate-550 flex flex-wrap gap-x-2.5 gap-y-1.5 leading-snug">
                <span className="hover:underline cursor-pointer">Help</span>
                <span>•</span>
                <span className="hover:underline cursor-pointer">Status</span>
                <span>•</span>
                <span className="hover:underline cursor-pointer">Writers</span>
                <span>•</span>
                <span className="hover:underline cursor-pointer">Blog</span>
                <span>•</span>
                <span className="hover:underline cursor-pointer">Careers</span>
                <span>•</span>
                <span className="hover:underline cursor-pointer">Privacy</span>
                <span>•</span>
                <span className="hover:underline cursor-pointer">Terms</span>
                <span>•</span>
                <span className="hover:underline cursor-pointer">About</span>
                <div className="pt-2 select-all font-mono">
                  © 2026 Blogging Platform
                </div>
              </div>

            </aside>
          )}

        </div>

        {/* Global Footer Newsletter enrolment */}
        {activeView === 'feed' && (
          <NewsletterBox />
        )}
      </main>

      {/* AUTHENTICATION OVERLAY DIALOG */}
      {authModalOpen && (
        <AuthModal
          onSuccess={handleLoginSuccess}
          onClose={() => setAuthModalOpen(false)}
        />
      )}

    </div>
  );
}
