import React, { useState, useEffect } from 'react';
import { Camera, Mail, Twitter, Github, Linkedin, Globe, Edit, Newspaper, BookMarked, Save, CheckCircle2, FileText } from 'lucide-react';
import api from '../lib/api';
import { User, Article } from '../types';
import FeedArticleCard from './FeedArticleCard';

interface ProfileViewProps {
  authorIdOrUsername: string;
  currentUser: User | null;
  onUpdateCurrentUser: (user: User) => void;
  onNavigateToArticle: (slug: string) => void;
  onOpenAuth: () => void;
  onLike: (e: React.MouseEvent, id: string) => void;
  onBookmark: (e: React.MouseEvent, id: string) => void;
  onFollow: (e: React.MouseEvent, id: string) => void;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=200',
  'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=200'
];

const PRESET_BANNERS = [
  { name: 'Minimal Slate', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1200' },
  { name: 'Developer Desk', url: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=1200' },
  { name: 'Summer Forest', url: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&q=80&w=1200' },
  { name: 'Cosmic Sky', url: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?auto=format&fit=crop&q=80&w=1200' },
  { name: 'Abstract Art', url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&q=80&w=1200' }
];

export default function ProfileView({
  authorIdOrUsername,
  currentUser,
  onUpdateCurrentUser,
  onNavigateToArticle,
  onOpenAuth,
  onLike,
  onBookmark,
  onFollow,
}: ProfileViewProps) {
  const [author, setAuthor] = useState<User | null>(null);
  const [publishedArticles, setPublishedArticles] = useState<Article[]>([]);
  const [bookmarkedArticles, setBookmarkedArticles] = useState<Article[]>([]);
  const [drafts, setDrafts] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editing Profile states
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editBanner, setEditBanner] = useState('');
  const [aiBannerPrompt, setAiBannerPrompt] = useState('');
  const [isGeneratingBanner, setIsGeneratingBanner] = useState(false);
  const [bannerAiError, setBannerAiError] = useState('');
  const [editTwitter, setEditTwitter] = useState('');
  const [editGithub, setEditGithub] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');
  const [editWebsite, setEditWebsite] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Profile tabs: 'stories' | 'bookmarks' | 'drafts'
  const [activeTab, setActiveTab] = useState<'stories' | 'bookmarks' | 'drafts'>('stories');

  const isOwnProfile = currentUser && author && currentUser.id === author.id;

  async function loadProfile() {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAuthorProfile(authorIdOrUsername);
      setAuthor(data.author);
      setPublishedArticles(data.articles);
      setBookmarkedArticles(data.bookmarkedArticles);

      // Prepopulate edit forms
      setEditName(data.author.displayName);
      setEditBio(data.author.bio || '');
      setEditAvatar(data.author.avatar);
      setEditBanner(data.author.banner || '');
      setEditTwitter(data.author.socialLinks?.twitter || '');
      setEditGithub(data.author.socialLinks?.github || '');
      setEditLinkedin(data.author.socialLinks?.linkedin || '');
      setEditWebsite(data.author.socialLinks?.website || '');

      // Load drafts if it is the owner
      if (currentUser && currentUser.id === data.author.id) {
        const myAll = await api.getMyArticles();
        setDrafts(myAll.filter(a => a.status === 'draft'));
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProfile();
  }, [authorIdOrUsername, currentUser?.id]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      const updated = await api.updateProfile({
        displayName: editName.trim(),
        bio: editBio.trim(),
        avatar: editAvatar,
        banner: editBanner,
        socialLinks: {
          twitter: editTwitter.trim(),
          github: editGithub.trim(),
          linkedin: editLinkedin.trim(),
          website: editWebsite.trim()
        }
      });

      onUpdateCurrentUser(updated);
      setAuthor(updated);
      setIsEditing(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to apply profile changes');
    }
  };

  const currentTabArticles = () => {
    if (activeTab === 'bookmarks') return bookmarkedArticles;
    if (activeTab === 'drafts') return drafts;
    return publishedArticles;
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-500 dark:text-slate-400">
        <p className="animate-pulse text-sm">Synchronizing portfolio items...</p>
      </div>
    );
  }

  if (error || !author) {
    return (
      <div className="max-w-xl mx-auto py-16 px-4 text-center">
        <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error || 'Author file not found'}</p>
        <button
          onClick={() => loadProfile()}
          className="py-1.5 px-4 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 cursor-pointer"
        >
          Try Reloading
        </button>
      </div>
    );
  }

  const isFollowing = currentUser ? currentUser.following.includes(author.id) : false;

  return (
    <div id="profile-container" className="max-w-4xl mx-auto px-4 py-8">
      
      {/* Save Success Alert */}
      {saveSuccess && (
        <div className="flex items-center gap-2 p-3 mb-6 rounded-lg bg-emerald-55 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-350 text-xs border border-emerald-150 dark:border-emerald-900/40 animate-bounce">
          <CheckCircle2 size={16} />
          <span>Profile configuration saved successfully!</span>
        </div>
      )}

      {/* Dynamic Profile Cover Banner */}
      <div id="profile-cover-banner" className="relative w-full h-40 sm:h-52 bg-slate-100 dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200/60 dark:border-slate-800 mb-8 group shadow-xs">
        <img
          src={author.banner || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1200'}
          alt={`${author.displayName}'s Profile Banner`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent pointer-events-none" />
        
        {isOwnProfile && (
          <button
            onClick={() => {
              setIsEditing(true);
              setTimeout(() => {
                const bannerEditEl = document.getElementById('banner-customization-section');
                if (bannerEditEl) {
                  bannerEditEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
              }, 150);
            }}
            className="absolute top-4 right-4 bg-slate-900/70 hover:bg-slate-900 dark:bg-black/60 dark:hover:bg-black border border-white/20 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-xs transition-colors text-white flex items-center gap-1.5 cursor-pointer shadow-md select-none"
          >
            <Camera size={13} />
            <span>Customize Cover</span>
          </button>
        )}
      </div>

      {/* Main Author Header Profile */}
      <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-8 p-6 sm:p-8 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-150/40 dark:border-slate-850/60 mb-8 text-left">
        <div className="relative shrink-0">
          <img
            src={author.avatar}
            alt={author.displayName}
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border border-slate-200 dark:border-slate-800 shadow-sm"
          />
        </div>

        <div className="flex-1 space-y-3.5 text-center md:text-left">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="font-serif text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {author.displayName}
              </h1>
              <p className="text-xs text-slate-400 dark:text-slate-500 font-mono">
                @{author.username} • Joined {new Date(author.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>

            <div className="flex items-center justify-center gap-2">
              {isOwnProfile ? (
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="py-1.5 px-4 rounded-full text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-350 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Edit size={12} />
                  <span>{isEditing ? 'Cancel Tune' : 'Tune Profile'}</span>
                </button>
              ) : (
                <button
                  onClick={(e) => currentUser ? onFollow(e, author.id) : onOpenAuth()}
                  className={`py-1.5 px-5 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    isFollowing
                      ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-350 hover:bg-slate-300 dark:hover:bg-slate-750'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-650'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow Author'}
                </button>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-650 dark:text-slate-350 max-w-2xl text-pretty leading-relaxed">
            {author.bio || "This author hasn't written a biography yet."}
          </p>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs font-mono">
            <div className="text-slate-600 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-white">{author.followersCount}</strong> Followers
            </div>
            <div className="text-slate-600 dark:text-slate-400">
              <strong className="text-slate-900 dark:text-white">{author.followingCount}</strong> Following
            </div>

            {/* Social Anchor Targets */}
            <div className="flex items-center gap-2 ml-2 border-l border-slate-205 dark:border-slate-800 pl-4 text-slate-450 dark:text-slate-500">
              {author.socialLinks?.twitter && (
                <a href={`https://${author.socialLinks.twitter}`} target="_blank" rel="noreferrer" className="hover:text-sky-500" title="Twitter">
                  <Twitter size={14} />
                </a>
              )}
              {author.socialLinks?.github && (
                <a href={`https://${author.socialLinks.github}`} target="_blank" rel="noreferrer" className="hover:text-black dark:hover:text-white" title="GitHub">
                  <Github size={14} />
                </a>
              )}
              {author.socialLinks?.linkedin && (
                <a href={`https://${author.socialLinks.linkedin}`} target="_blank" rel="noreferrer" className="hover:text-blue-650" title="LinkedIn">
                  <Linkedin size={14} />
                </a>
              )}
              {author.socialLinks?.website && (
                <a href={`https://${author.socialLinks.website}`} target="_blank" rel="noreferrer" className="hover:text-emerald-500" title="Website Portfolio">
                  <Globe size={14} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Editing Form Sheet */}
      {isEditing && isOwnProfile && (
        <form onSubmit={handleUpdateProfile} className="p-6 bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800 rounded-2xl shadow-xs space-y-4 mb-8 text-left">
          <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
            Tune Personal Settings
          </h2>          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">DisplayName</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full text-xs p-2 rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-950 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-550"
                required
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Select Profile Avatar</label>
              <div className="flex flex-wrap gap-2.5 items-center">
                {PRESET_AVATARS.map((av, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setEditAvatar(av)}
                    className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                      editAvatar === av ? 'border-emerald-500 scale-110' : 'border-transparent opacity-60'
                    }`}
                  >
                    <img src={av} alt="Avatar selector option" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Banner Customize / AI Generation Block */}
          <div id="banner-customization-section" className="p-4 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/60 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-850 dark:text-slate-100 uppercase tracking-wider">Profile cover header</h3>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">Choose a stunning visual representation or craft a fresh design using Gemini AI</p>
              </div>
            </div>

            {/* Current Draft Banner Preview */}
            <div className="relative w-full h-24 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-850 bg-slate-200 dark:bg-slate-900 group">
              <img
                src={editBanner || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1200'}
                alt="Banner Preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                <span className="text-[10px] font-mono text-white/95 font-black bg-black/40 px-2 py-0.5 rounded uppercase tracking-wider backdrop-blur-xs shadow-xs">
                  Cover Draft Slate
                </span>
              </div>
            </div>

            {/* AI Generator Panel */}
            <div className="space-y-2 pb-2">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-350">
                ✨ Gemini AI Breathtaking Banner Generator
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiBannerPrompt}
                  onChange={(e) => setAiBannerPrompt(e.target.value)}
                  placeholder="e.g. moody dark cyberpunk synthwave tech room with neon lamps..."
                  className="flex-1 text-xs p-2 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-850 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-550"
                  disabled={isGeneratingBanner}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!aiBannerPrompt.trim()) return;
                    setIsGeneratingBanner(true);
                    setBannerAiError('');
                    try {
                      const result = await api.suggestBanner(aiBannerPrompt.trim());
                      setEditBanner(result.bannerUrl);
                      setBannerAiError('');
                      setAiBannerPrompt('');
                    } catch (err: any) {
                      setBannerAiError(err.message || 'Gemini artist model failed.');
                    } finally {
                      setIsGeneratingBanner(false);
                    }
                  }}
                  disabled={isGeneratingBanner || !aiBannerPrompt.trim()}
                  className="py-2 px-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 shrink-0 select-none cursor-pointer"
                >
                  {isGeneratingBanner ? (
                    <>
                      <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Styling...</span>
                    </>
                  ) : (
                    <>
                      <span>Generate</span>
                    </>
                  )}
                </button>
              </div>
              {bannerAiError && (
                <p className="text-[10px] text-red-500 font-medium font-mono">{bannerAiError}</p>
              )}
            </div>

            {/* Presets and custom URL combo */}
            <div className="space-y-2 pt-2 border-t border-slate-150 dark:border-slate-800">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                Or SELECT PRESETS
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PRESET_BANNERS.map((cur, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setEditBanner(cur.url)}
                    className={`p-2 rounded-lg text-left relative overflow-hidden h-14 border transition-all cursor-pointer group ${
                      editBanner === cur.url ? 'border-emerald-500 scale-98 shadow-xs ring-1 ring-emerald-500' : 'border-slate-200 dark:border-slate-800 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img src={cur.url} alt={cur.name} referrerPolicy="no-referrer" className="absolute inset-0 w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/50 group-hover:bg-black/35 transition-colors" />
                    <span className="relative z-10 block text-[9px] font-bold text-white leading-tight font-serif truncate mt-auto">
                      {cur.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Manual Cover Image URL Option */}
            <div className="pt-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">
                Custom Banner Image Link
              </label>
              <input
                type="url"
                value={editBanner}
                onChange={(e) => setEditBanner(e.target.value)}
                placeholder="https://images.unsplash.com/your-custom-image-link..."
                className="w-full text-xs p-2 rounded-lg bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-850 text-slate-900 dark:text-white font-mono focus:outline-hidden focus:border-emerald-550"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Biography</label>
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              rows={3}
              placeholder="Tell readers about yourself, your background, and topics you blog about..."
              className="w-full text-xs p-2.5 rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-950 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:border-emerald-550"
            />
          </div>

          <div className="border-t border-slate-50 dark:border-slate-850 pt-4">
            <h3 className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Social Medias Handles</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
              <div className="flex items-center bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <span className="p-2.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-500"><Twitter size={14} /></span>
                <input
                  type="text"
                  placeholder="twitter.com/yourhandle"
                  value={editTwitter}
                  onChange={(e) => setEditTwitter(e.target.value)}
                  className="flex-1 bg-transparent px-3 py-1.5 focus:outline-hidden text-slate-900 dark:text-white text-xs border-none"
                />
              </div>

              <div className="flex items-center bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <span className="p-2.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-500"><Github size={14} /></span>
                <input
                  type="text"
                  placeholder="github.com/yourhandle"
                  value={editGithub}
                  onChange={(e) => setEditGithub(e.target.value)}
                  className="flex-1 bg-transparent px-3 py-1.5 focus:outline-hidden text-slate-900 dark:text-white text-xs border-none"
                />
              </div>

              <div className="flex items-center bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <span className="p-2.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-500"><Linkedin size={14} /></span>
                <input
                  type="text"
                  placeholder="linkedin.com/in/yourhandle"
                  value={editLinkedin}
                  onChange={(e) => setEditLinkedin(e.target.value)}
                  className="flex-1 bg-transparent px-3 py-1.5 focus:outline-hidden text-slate-900 dark:text-white text-xs border-none"
                />
              </div>

              <div className="flex items-center bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                <span className="p-2.5 bg-slate-100 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 text-slate-500"><Globe size={14} /></span>
                <input
                  type="text"
                  placeholder="yourwebsite.me"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  className="flex-1 bg-transparent px-3 py-1.5 focus:outline-hidden text-slate-900 dark:text-white text-xs border-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-3.5">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="py-1.5 px-4 text-xs font-semibold text-slate-500 hover:text-slate-805 dark:hover:text-slate-200"
            >
              Discard
            </button>
            <button
              type="submit"
              id="profile-save-btn"
              className="py-1.5 px-4 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-650 text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
            >
              <Save size={13} />
              Save Configuration
            </button>
          </div>
        </form>
      )}

      {/* Tabs list toggle */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6">
        <button
          onClick={() => setActiveTab('stories')}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === 'stories'
              ? 'border-emerald-650 text-emerald-600 dark:border-emerald-450 dark:text-emerald-405'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Newspaper size={14} />
          <span>Stories ({publishedArticles.length})</span>
        </button>

        {isOwnProfile && (
          <>
            <button
              onClick={() => setActiveTab('drafts')}
              className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                activeTab === 'drafts'
                  ? 'border-emerald-650 text-emerald-600 dark:border-emerald-450 dark:text-emerald-405'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileText size={14} />
              <span>Drafts ({drafts.length})</span>
            </button>
            
            <button
              onClick={() => setActiveTab('bookmarks')}
              className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                activeTab === 'bookmarks'
                  ? 'border-emerald-650 text-emerald-600 dark:border-emerald-450 dark:text-emerald-405'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <BookMarked size={14} />
              <span>Bookmarks ({bookmarkedArticles.length})</span>
            </button>
          </>
        )}
      </div>

      {/* Articles list layout */}
      <div className="space-y-6">
        {currentTabArticles().length === 0 ? (
          <div className="py-14 text-center bg-slate-50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850/50 rounded-xl px-4">
            <Newspaper size={32} className="mx-auto text-slate-300 dark:text-slate-750 mb-3" />
            <p className="text-xs text-slate-400 dark:text-slate-500 font-medium">
              {activeTab === 'stories' && "No published stories found here yet."}
              {activeTab === 'drafts' && "No drafts saved. Express your creative mind in the editor!"}
              {activeTab === 'bookmarks' && "No bookmarked articles recorded."}
            </p>
          </div>
        ) : (
          currentTabArticles().map((art) => (
            <FeedArticleCard
              key={art.id}
              article={art}
              currentUser={currentUser}
              onLike={onLike}
              onBookmark={onBookmark}
              onFollow={onFollow}
              onClick={() => onNavigateToArticle(art.slug)}
            />
          ))
        )}
      </div>

    </div>
  );
}
