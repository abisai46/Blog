import React, { useState, useEffect } from 'react';
import { Shield, Users, Newspaper, Eye, Heart, ListCollapse, Trash2, Edit, AlertTriangle, ShieldCheck, Mail, Check, RefreshCw } from 'lucide-react';
import api from '../lib/api';
import { User, Article, DashboardStats, NewsletterSubscriber } from '../types';

interface DashboardViewProps {
  currentUser: User | null;
  onNavigateToArticle: (slug: string) => void;
}

export default function DashboardView({ currentUser, onNavigateToArticle }: DashboardViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<Omit<User, 'passwordHash' | 'bookmarks' | 'following'>[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);

  // Administrative views: 'metrics' | 'articles' | 'users' | 'subs'
  const [activeTab, setActiveTab] = useState<'metrics' | 'articles' | 'users' | 'subs'>('metrics');
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  // Editing moderate states
  const [modifyingArticleId, setModifyingArticleId] = useState<string | null>(null);
  const [modTitle, setModTitle] = useState('');
  const [modCategory, setModCategory] = useState('Technology');
  const [modStatus, setModStatus] = useState<'draft' | 'published'>('published');

  const loadAdminData = async () => {
    setLoading(true);
    setErr('');
    try {
      if (!currentUser || currentUser.role !== 'admin') {
        throw new Error('Access Denied. You must be an administrator to view this page.');
      }

      const [statsRes, usersRes, articlesRes, subsRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getArticles(), // all articles
        api.getAdminSubscribers()
      ]);

      setStats(statsRes);
      setUsers(usersRes);
      setArticles(articlesRes);
      setSubscribers(subsRes);
    } catch (e: any) {
      setErr(e.message || 'Failed to sync developer metadata');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [currentUser?.id]);

  const handleDeleteUser = async (userId: string, displayName: string) => {
    if (userId === currentUser?.id) {
      alert('Safety Lock: You cannot delete your own Administrator account.');
      return;
    }
    if (!confirm(`Are you absolutely sure you want to delete user "${displayName}"? Doing so will purge all articles, comments, and records authored by them!`)) return;

    try {
      await api.deleteUser(userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      // Reload db metrics
      const freshStats = await api.getAdminStats();
      setStats(freshStats);
      // Remove local copy of deleted articles
      setArticles((prev) => prev.filter((a) => a.authorId !== userId));
    } catch (e: any) {
      alert(e.message || 'Failed to remove user account');
    }
  };

  const handleDeleteArticle = async (articleId: string) => {
    if (!confirm('Are you sure you want to moderate and delete this article entirely?')) return;
    try {
      await api.deleteArticle(articleId);
      setArticles((prev) => prev.filter((a) => a.id !== articleId));
      const freshStats = await api.getAdminStats();
      setStats(freshStats);
    } catch (e: any) {
      alert(e.message || 'Failed to delete selected article');
    }
  };

  const handleOpenModeration = (art: Article) => {
    setModifyingArticleId(art.id);
    setModTitle(art.title);
    setModCategory(art.categories[0] || 'Technology');
    setModStatus(art.status);
  };

  const handleSaveModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modifyingArticleId) return;

    try {
      await api.moderateArticle(modifyingArticleId, {
        status: modStatus,
        title: modTitle.trim(),
        categories: [modCategory]
      });

      setArticles((prev) =>
        prev.map((a) =>
          a.id === modifyingArticleId
            ? { ...a, title: modTitle.trim(), status: modStatus, categories: [modCategory] }
            : a
        )
      );
      setModifyingArticleId(null);
      const freshStats = await api.getAdminStats();
      setStats(freshStats);
    } catch (e: any) {
      alert(e.message || 'Moderation edit failed');
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-slate-500 dark:text-slate-400 font-sans">
        <RefreshCw className="animate-spin mx-auto text-emerald-500 mb-3" size={24} />
        <p className="pulse text-xs">Assembling administrative telemetry...</p>
      </div>
    );
  }

  if (err || !currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center">
        <Shield className="mx-auto text-rose-500 mb-4 animate-bounce" size={40} />
        <h2 className="font-serif text-lg font-bold text-slate-900 dark:text-white mb-2">Restricted Space</h2>
        <p className="text-red-600 dark:text-red-400 text-xs mb-6 select-all">{err || 'This panel is exclusive to site administrators.'}</p>
      </div>
    );
  }

  return (
    <div id="admin-dashboard-container" className="max-w-6xl mx-auto px-4 py-8 text-left font-sans">
      
      {/* Top Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800 mb-8">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="text-emerald-500" />
            <span>Developer Control Center</span>
          </h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-0.5">
            Admin Profile: {currentUser.displayName} (@{currentUser.username})
          </p>
        </div>

        <button
          onClick={() => loadAdminData()}
          className="self-start py-1.5 px-4 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100/70 border border-emerald-150/40 cursor-pointer shadow-xs flex items-center gap-1.5"
        >
          <RefreshCw size={12} />
          <span>Synchronize Telemetry</span>
        </button>
      </div>

      {/* Tabs Selection bar */}
      <div className="flex flex-wrap border-b border-slate-100 dark:border-slate-800 mb-6">
        <button
          onClick={() => { setActiveTab('metrics'); setModifyingArticleId(null); }}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === 'metrics'
              ? 'border-emerald-650 text-emerald-600 dark:border-emerald-450 dark:text-emerald-405'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <ListCollapse size={14} />
          Metrics Overview
        </button>

        <button
          onClick={() => { setActiveTab('articles'); setModifyingArticleId(null); }}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === 'articles'
              ? 'border-emerald-650 text-emerald-600 dark:border-emerald-450 dark:text-emerald-405'
              : 'border-transparent text-slate-500 hover:text-slate-805 dark:hover:text-slate-200'
          }`}
        >
          <Newspaper size={14} />
          Moderate Stories ({articles.length})
        </button>

        <button
          onClick={() => { setActiveTab('users'); setModifyingArticleId(null); }}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === 'users'
              ? 'border-emerald-650 text-emerald-600 dark:border-emerald-450 dark:text-emerald-405'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Users size={14} />
          Manage Accounts ({users.length})
        </button>

        <button
          onClick={() => { setActiveTab('subs'); setModifyingArticleId(null); }}
          className={`py-3 px-5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
            activeTab === 'subs'
              ? 'border-emerald-650 text-emerald-600 dark:border-emerald-450 dark:text-emerald-405'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          <Mail size={14} />
          Newsletter Subs ({subscribers.length})
        </button>
      </div>

      {/* RENDER ACTIVE WINDOW */}
      {stats && activeTab === 'metrics' && (
        <div className="space-y-8 animate-fade-in text-xs">
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 text-slate-450 dark:text-slate-500 mb-2">
                <Shield size={14} />
                <span className="font-semibold">Team Roles</span>
              </div>
              <p className="font-mono text-2xl font-black text-slate-900 dark:text-white">Admin</p>
              <span className="text-[10px] text-slate-400">Authorization level</span>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850">
              <div className="flex items-center gap-2 text-slate-455 dark:text-slate-500 mb-2">
                <Users size={14} />
                <span className="font-semibold">Total Accounts</span>
              </div>
              <p className="font-mono text-2xl font-black text-emerald-600 dark:text-emerald-400">{stats.totalUsers}</p>
              <span className="text-[10px] text-slate-400">Registered creators</span>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-855">
              <div className="flex items-center gap-2 text-slate-455 dark:text-slate-500 mb-2">
                <Newspaper size={14} />
                <span className="font-semibold">Published Posts</span>
              </div>
              <p className="font-mono text-2xl font-black text-slate-850 dark:text-white">{stats.totalPublished}</p>
              <span className="text-[10px] text-slate-400">Total live articles</span>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850">
              <div className="flex items-center gap-2 text-slate-455 dark:text-slate-500 mb-2">
                <Heart size={14} />
                <span className="font-semibold">Total Likes</span>
              </div>
              <p className="font-mono text-2xl font-black text-rose-500">{stats.totalLikes}</p>
              <span className="text-[10px] text-slate-405">Article reactions count</span>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 text-slate-455 dark:text-slate-500 mb-2">
                <Eye size={14} />
                <span className="font-semibold">Total Reads</span>
              </div>
              <p className="font-mono text-2xl font-black text-blue-500">{stats.totalViews}</p>
              <span className="text-[10px] text-slate-400">All views registered</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Status breakdown */}
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 text-xs">
              <h3 className="font-serif text-sm font-bold text-slate-855 dark:text-white mb-4">
                Stories Status Distribution
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between font-semibold mb-1 text-[11px]">
                    <span className="text-slate-700 dark:text-slate-350">Published Stories</span>
                    <span className="text-slate-900 dark:text-white">{stats.totalPublished} ({Math.round(stats.totalPublished / (stats.totalPublished + stats.totalDrafts || 1) * 100)}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                      style={{ width: `${(stats.totalPublished / (stats.totalPublished + stats.totalDrafts || 1)) * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-semibold mb-1 text-[11px]">
                    <span className="text-slate-705 dark:text-slate-350">In-Progress Drafts</span>
                    <span className="text-slate-900 dark:text-white">{stats.totalDrafts} ({Math.round(stats.totalDrafts / (stats.totalPublished + stats.totalDrafts || 1) * 100)}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-400 transition-all"
                      style={{ width: `${(stats.totalDrafts / (stats.totalPublished + stats.totalDrafts || 1)) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Category breakdown rendering */}
            <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850">
              <h3 className="font-serif text-sm font-bold text-slate-855 dark:text-white mb-4">
                Articles Categorization Split
              </h3>
              <div className="space-y-3 max-h-[170px] overflow-y-auto pr-1 no-scrollbar text-xs">
                {stats.categoriesCount.length === 0 ? (
                  <p className="text-slate-455 text-center py-6">No articles sorted yet.</p>
                ) : (
                  stats.categoriesCount.map((cat, i) => {
                    const totalArticlesCount = stats.totalPublished + stats.totalDrafts || 1;
                    const percent = Math.round((cat.count / totalArticlesCount) * 100);

                    return (
                      <div key={i}>
                        <div className="flex justify-between font-mono text-[10px] font-bold text-slate-650 dark:text-slate-400 mb-1">
                          <span className="uppercase">{cat.category}</span>
                          <span>{cat.count} story • {percent}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 transition-all"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ARTICLE MODERATION TAB */}
      {activeTab === 'articles' && (
        <div className="space-y-6 animate-fade-in">
          {modifyingArticleId && (
            <form onSubmit={handleSaveModeration} className="p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs space-y-4">
              <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-150 dark:border-slate-850 flex items-center gap-1.5">
                <Edit size={14} className="text-amber-500" />
                <span>Moderate Article: "{modTitle.substring(0, 40)}"</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-slate-500 font-semibold">Moderate Title</label>
                  <input
                    type="text"
                    value={modTitle}
                    onChange={(e) => setModTitle(e.target.value)}
                    className="w-full p-2 bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg focus:outline-hidden text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-slate-500 font-semibold">Moderator Status</label>
                  <select
                    value={modStatus}
                    onChange={(e) => setModStatus(e.target.value as 'draft' | 'published')}
                    className="w-full p-2 bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800 text-slate-900 dark:text-white rounded-lg focus:outline-hidden text-xs"
                  >
                    <option value="published">Published (Visible)</option>
                    <option value="draft">Draft (Restricted)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModifyingArticleId(null)}
                  className="py-1.5 px-3 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-1.5 px-4 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-650 text-white text-xs font-bold rounded-lg cursor-pointer shadow-xs flex items-center gap-1"
                >
                  <Check size={12} />
                  Moderate Post
                </button>
              </div>
            </form>
          )}

          {/* List/Table of all stories */}
          <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-105 dark:border-slate-800 rounded-2xl shadow-xs">
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 text-slate-550 dark:text-slate-400 uppercase tracking-wider font-mono font-bold">
                  <th className="py-3 px-4 text-left">Post Title</th>
                  <th className="py-3 px-4 text-left">Author</th>
                  <th className="py-3 px-3 text-left">Category</th>
                  <th className="py-3 px-3 text-left">Views</th>
                  <th className="py-3 px-3 text-left">Status</th>
                  <th className="py-3 px-4 text-right">Moderations</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-850">
                {articles.map((art) => (
                  <tr key={art.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-955 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-850 dark:text-gray-150 max-w-[240px]">
                      <button
                        onClick={() => onNavigateToArticle(art.slug)}
                        className="hover:underline text-left cursor-pointer truncate block"
                      >
                        {art.title}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-slate-650 dark:text-slate-350">{art.authorName}</td>
                    <td className="py-3.5 px-3 font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {art.categories.join(', ')}
                    </td>
                    <td className="py-3.5 px-3 text-slate-505 dark:text-slate-400 font-mono">{art.viewsCount || 0}</td>
                    <td className="py-3.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        art.status === 'published'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-450'
                          : 'bg-orange-50 text-orange-700 dark:bg-orange-950/20 dark:text-orange-450'
                      }`}>
                        {art.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right flex items-center justify-end gap-2 text-slate-400">
                      <button
                        onClick={() => handleOpenModeration(art)}
                        className="p-1 hover:text-amber-500 transition-colors cursor-pointer"
                        title="Moderate settings"
                      >
                        <Edit size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteArticle(art.id)}
                        className="p-1 hover:text-red-500 transition-colors cursor-pointer"
                        title="Delete article"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ACCOUNTS MANAGEMENT TAB */}
      {activeTab === 'users' && (
        <div className="space-y-6 animate-fade-in">
          <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-105 dark:border-slate-800 rounded-2xl shadow-xs">
            <table className="w-full min-w-[600px] border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-105 dark:border-slate-800 text-slate-550 dark:text-slate-400 uppercase tracking-wider font-mono font-bold">
                  <th className="py-3 px-4 text-left">Display Name</th>
                  <th className="py-3 px-4 text-left">Username</th>
                  <th className="py-3 px-4 text-left">Email Address</th>
                  <th className="py-3 px-3 text-left">Role</th>
                  <th className="py-3 px-4 text-left">Date Joined</th>
                  <th className="py-3 px-4 text-right">Delete Account</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-850">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-955 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-850 dark:text-gray-150">{u.displayName}</td>
                    <td className="py-3.5 px-4 text-slate-500 font-mono">@{u.username}</td>
                    <td className="py-3.5 px-4 text-slate-655 dark:text-slate-400 truncate">{u.email}</td>
                    <td className="py-3.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        u.role === 'admin'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-450'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-gray-300'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 dark:text-slate-500 font-mono">
                      {new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleDeleteUser(u.id, u.displayName)}
                        disabled={u.id === currentUser?.id}
                        className={`p-1 transition-colors cursor-pointer ${
                          u.id === currentUser?.id
                            ? 'text-slate-200 dark:text-slate-800 cursor-not-allowed'
                            : 'text-slate-400 hover:text-red-500'
                        }`}
                        title={u.id === currentUser?.id ? 'Cannot self purge' : 'Purge user'}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBSCRIBERS LISTING TAB */}
      {activeTab === 'subs' && (
        <div className="space-y-6 animate-fade-in text-xs">
          <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-105 dark:border-slate-800 rounded-2xl shadow-xs">
            <table className="w-full min-w-[400px] border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 border-b border-slate-105 dark:border-slate-800 text-slate-550 dark:text-slate-400 uppercase tracking-wider font-mono font-bold">
                  <th className="py-3 px-4 text-left">Subscriber Email</th>
                  <th className="py-3 px-4 text-right">Subscription Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-850">
                {subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="py-8 text-center text-slate-400">
                      No email newsletter enrollments exist yet.
                    </td>
                  </tr>
                ) : (
                  subscribers.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-955">
                      <td className="py-3.5 px-4 font-semibold text-slate-850 dark:text-gray-150">{sub.email}</td>
                      <td className="py-3.5 px-4 text-right text-slate-450 dark:text-slate-500 font-mono">
                        {new Date(sub.subscribedAt).toLocaleString('en-US')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
