import { useState, useEffect } from 'react';
import { Heart, Bookmark, ArrowLeft, Twitter, Linkedin, Link, Check, Eye, UserPlus, UserMinus, Flame, Edit } from 'lucide-react';
import api from '../lib/api';
import { Article, User } from '../types';
import CommentSection from './CommentSection';

interface ArticleDetailProps {
  slug: string;
  currentUser: User | null;
  onNavigateToAuthor: (id: string) => void;
  onNavigateToEdit: (id: string) => void;
  onBack: () => void;
  onOpenAuth: () => void;
  onLike: (slug: string) => void;
  onBookmark: (id: string) => void;
  onFollow: (id: string) => void;
  allArticles: Article[];
  onNavigateToArticle: (slug: string) => void;
}

export default function ArticleDetail({
  slug,
  currentUser,
  onNavigateToAuthor,
  onNavigateToEdit,
  onBack,
  onOpenAuth,
  onLike,
  onBookmark,
  onFollow,
  allArticles,
  onNavigateToArticle,
}: ArticleDetailProps) {
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    async function loadArticle() {
      setLoading(true);
      setError('');
      try {
        const details = await api.getArticleBySlug(slug);
        setArticle(details);
      } catch (err: any) {
        setError(err.message || 'Failed to open article details');
      } finally {
        setLoading(false);
      }
    }
    loadArticle();
  }, [slug]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <div className="py-24 text-center text-slate-500 dark:text-slate-405">
        <p className="animate-pulse text-xs font-mono">Decoding article assets...</p>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center">
        <p className="text-red-650 dark:text-red-405 text-sm mb-4">{error || 'Article details cannot be fetched.'}</p>
        <button
          onClick={onBack}
          className="py-1.5 px-4 text-xs font-bold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 cursor-pointer shadow-xs"
        >
          Return to Feed
        </button>
      </div>
    );
  }

  const isLiked = currentUser ? article.likes.includes(currentUser.id) : false;
  const isBookmarked = currentUser ? currentUser.bookmarks.includes(article.id) : false;
  const isFollowing = currentUser ? currentUser.following.includes(article.authorId) : false;
  const isAuthor = currentUser && currentUser.id === article.authorId;

  const formattedDate = new Date(article.createdAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  // Calculate related articles (share same categories or author, except itself)
  const related = allArticles
    .filter(a => a.id !== article.id && a.status === 'published' && (
      a.authorId === article.authorId ||
      a.categories.some(cat => article.categories.includes(cat))
    ))
    .slice(0, 3);

  return (
    <article id="article-detail-container" className="max-w-3xl mx-auto px-4 py-8 text-left">
      
      {/* Back button and author action */}
      <div className="flex items-center justify-between gap-4 mb-6 select-none font-sans text-xs">
        <button
          onClick={onBack}
          id="back-to-feed-btn"
          className="flex items-center gap-1 text-slate-500 hover:text-slate-850 dark:hover:text-white transition-colors cursor-pointer font-semibold"
        >
          <ArrowLeft size={14} />
          <span>Back to stories</span>
        </button>

        {isAuthor && (
          <button
            onClick={() => onNavigateToEdit(article.id)}
            className="py-1 px-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-lg font-semibold hover:border-slate-350 dark:hover:border-slate-750 transition-all flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-400"
          >
            <Edit size={12} />
            <span>Edit Article Settings</span>
          </button>
        )}
      </div>

      {/* Main Title, Subtitle and Category */}
      <div className="space-y-3 pb-5">
        <div className="flex items-center gap-2">
          {article.categories.map((cat, i) => (
            <span
              key={i}
              className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-450 uppercase tracking-wider"
            >
              {cat}
            </span>
          ))}
        </div>

        <h1 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-920 dark:text-white leading-tight">
          {article.title}
        </h1>

        {article.subtitle && (
          <p className="font-sans text-base sm:text-lg font-semibold text-slate-700 dark:text-gray-300 leading-normal">
            {article.subtitle}
          </p>
        )}
      </div>

      {/* Author Bar Block */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 border-t border-b border-slate-100 dark:border-slate-850 my-6 font-sans select-none text-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigateToAuthor(article.authorId)}
            className="w-10 h-10 rounded-full overflow-hidden border border-slate-100 dark:border-slate-800 shrink-0 cursor-pointer"
          >
            <img src={article.authorAvatar} alt={article.authorName} className="w-full h-full object-cover" />
          </button>
          
          <div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigateToAuthor(article.authorId)}
                className="font-bold text-slate-850 dark:text-white hover:underline cursor-pointer"
              >
                {article.authorName}
              </button>
              
              {currentUser && currentUser.id !== article.authorId && (
                <button
                  onClick={() => onFollow(article.authorId)}
                  className={`text-[10px] py-0.5 px-2 rounded-full font-bold transition-all cursor-pointer ${
                    isFollowing
                      ? 'bg-slate-100 text-slate-600 dark:bg-slate-850 dark:text-slate-400 hover:text-red-500'
                      : 'text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/20'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
              )}
            </div>
            <p className="text-[10px] text-slate-550 dark:text-slate-350 font-mono mt-0.5">
              Published on {formattedDate} • {article.readTime} min read
            </p>
          </div>
        </div>

        {/* Action Widgets details */}
        <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400 font-sans">
          
          {/* Views count */}
          <div className="flex items-center gap-1.5 text-[11px] font-mono mr-2" title="Total public views">
            <Eye size={13} />
            <span>{article.viewsCount || 0} views</span>
          </div>

          <div className="h-4 w-px bg-slate-205 dark:bg-slate-800" />

          {/* Social shares */}
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(window.location.href)}`}
            target="_blank"
            rel="noreferrer"
            className="p-1 hover:text-[#1DA1F2] transition-colors"
            title="Share on Twitter"
          >
            <Twitter size={14} />
          </a>
          
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`}
            target="_blank"
            rel="noreferrer"
            className="p-1 hover:text-[#0077B5] transition-colors"
            title="Share on LinkedIn"
          >
            <Linkedin size={14} />
          </a>

          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1 px-2 py-0.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-md text-[10px] font-bold text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            title="Copy post link"
          >
            {copiedLink ? (
              <>
                <Check size={11} className="text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Link size={11} />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Featured Header Illustration Image */}
      {article.featuredImage && (
        <div className="w-full h-56 sm:h-96 shrink-0 overflow-hidden rounded-2xl bg-slate-50 border border-slate-100 dark:border-slate-850 mb-8 self-center select-none">
          <img src={article.featuredImage} alt="Cover hero" className="w-full h-full object-cover" />
        </div>
      )}

      {/* Custom Core Paragraph Typography renderer */}
      <div className="markdown-body font-serif text-slate-850 dark:text-gray-150 leading-relaxed text-sm sm:text-base space-y-5 whitespace-pre-line focus:outline-hidden pb-8 border-b border-slate-155 dark:border-slate-850">
        {article.content ? (
          article.content.split('\n\n').map((paragraph, index) => {
            if (paragraph.startsWith('### ')) {
              return (
                <h3 key={index} className="font-sans text-lg sm:text-xl font-bold tracking-tight text-slate-900 col-span-2 dark:text-white pt-3 mb-1">
                  {paragraph.replace('### ', '')}
                </h3>
              );
            }
            if (paragraph.startsWith('#### ')) {
              return (
                <h4 key={index} className="font-sans text-base sm:text-lg font-bold text-slate-800 dark:text-gray-150 pt-2 mb-1">
                  {paragraph.replace('#### ', '')}
                </h4>
              );
            }
            if (paragraph.startsWith('> ')) {
              return (
                <blockquote key={index} className="border-l-3 border-slate-900 dark:border-slate-100 pl-4 py-1 italic font-serif text-slate-800 dark:text-slate-200 my-4 bg-slate-50/50 dark:bg-slate-950/20 p-2 rounded-r-lg">
                  {paragraph.replace('> ', '')}
                </blockquote>
              );
            }
            if (paragraph.startsWith('* ')) {
              return (
                <ul key={index} className="list-disc pl-5 text-sm space-y-1.5 my-3 font-sans text-slate-800 dark:text-slate-200">
                  {paragraph.split('\n').map((li, i) => (
                    <li key={i}>{li.replace('* ', '')}</li>
                  ))}
                </ul>
              );
            }
            if (paragraph.startsWith('```')) {
              const cleaned = paragraph.replace(/```[a-zA-Z]*/, '').replace(/```$/, '');
              return (
                <pre key={index} className="p-4 bg-slate-50 dark:bg-slate-950 font-mono text-xs rounded-xl border border-slate-100 dark:border-slate-850 overflow-x-auto my-4 max-w-full text-slate-800 dark:text-slate-200">
                  {cleaned}
                </pre>
              );
            }
            return <p key={index}>{paragraph}</p>;
          })
        ) : (
          <p className="text-center italic text-slate-400 py-10">No body content specified for this story.</p>
        )}
      </div>

      {/* Actions Metabar Footer */}
      <div className="flex items-center justify-between py-5 text-slate-600 dark:text-slate-400 font-sans border-b border-slate-100 dark:border-slate-850 select-none text-xs">
        <div className="flex items-center gap-4">
          <button
            onClick={() => currentUser ? onLike(article.slug) : onOpenAuth()}
            className={`flex items-center gap-1.5 font-bold hover:text-rose-500 transition-colors cursor-pointer ${
              isLiked ? 'text-rose-500 font-extrabold' : ''
            }`}
          >
            <Heart size={15} className={isLiked ? 'fill-rose-500 text-rose-500 scale-110' : ''} />
            <span>{article.likes.length} Claps</span>
          </button>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 font-bold hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
            title="Copy article link to clipboard"
          >
            {copiedLink ? (
              <>
                <Check size={15} className="text-emerald-600 dark:text-emerald-405" />
                <span className="text-emerald-600 dark:text-emerald-405 font-extrabold">Link &amp; Metadata Copied!</span>
              </>
            ) : (
              <>
                <Link size={15} />
                <span>Copy Link</span>
              </>
            )}
          </button>
        </div>

        <button
          onClick={() => currentUser ? onBookmark(article.id) : onOpenAuth()}
          className={`hover:text-amber-500 transition-colors flex items-center gap-1.5 font-semibold cursor-pointer ${
            isBookmarked ? 'text-amber-500' : ''
          }`}
        >
          <Bookmark size={15} className={isBookmarked ? 'fill-amber-500 text-amber-500 scale-110' : ''} />
          <span>{isBookmarked ? 'Saved to Bookmarks' : 'Bookmark story'}</span>
        </button>
      </div>

      {/* Comments responses drawer */}
      <CommentSection
        articleId={article.id}
        currentUser={currentUser}
        onOpenAuth={onOpenAuth}
        onCommentsCountChange={(count) => {
          setArticle(prev => prev ? { ...prev, commentsCount: count } : null);
        }}
      />

      {/* RELATED / RECOMMENDED READINGS */}
      {related.length > 0 && (
        <section id="recommended-stories" className="mt-14 pt-10 border-t border-slate-100 dark:border-slate-850 text-left font-sans select-none text-xs">
          <div className="flex items-center gap-1.5 mb-6 text-slate-800 dark:text-white">
            <Flame size={17} className="text-orange-550 fill-orange-550" />
            <h3 className="font-serif text-base sm:text-lg font-bold">
              Related recommended stories
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {related.map((art) => (
              <div
                key={art.id}
                onClick={() => onNavigateToArticle(art.slug)}
                className="p-4 bg-slate-50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-850 hover:border-slate-200 dark:hover:border-slate-750 rounded-xl transition-all group flex flex-col justify-between cursor-pointer text-left h-full"
              >
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5">
                    <img src={art.authorAvatar} alt={art.authorName} className="w-5 h-5 rounded-full object-cover border border-slate-100 dark:border-slate-850" />
                    <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 truncate">{art.authorName}</span>
                  </div>
                  <h4 className="font-serif text-xs font-bold leading-snug line-clamp-2 text-slate-900 dark:text-white group-hover:text-emerald-555 transition-colors">
                    {art.title}
                  </h4>
                </div>
                <div className="text-[9px] text-slate-500 dark:text-slate-400 font-mono mt-3">
                  {art.readTime} min read
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

    </article>
  );
}
