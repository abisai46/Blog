import React from 'react';
import { Heart, Bookmark, UserPlus, UserMinus, Eye } from 'lucide-react';
import { Article, User } from '../types';

interface FeedArticleCardProps {
  key?: any;
  article: Article;
  currentUser: User | null;
  onLike: (e: React.MouseEvent, id: string) => void;
  onBookmark: (e: React.MouseEvent, id: string) => void;
  onFollow: (e: React.MouseEvent, targetAuthorId: string) => void;
  onClick: () => void;
}

export default function FeedArticleCard({
  article,
  currentUser,
  onLike,
  onBookmark,
  onFollow,
  onClick,
}: FeedArticleCardProps) {
  const isLiked = currentUser ? article.likes.includes(currentUser.id) : false;
  const isBookmarked = currentUser ? currentUser.bookmarks.includes(article.id) : false;
  const isFollowing = currentUser ? currentUser.following.includes(article.authorId) : false;

  const formattedDate = new Date(article.createdAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <article
      onClick={onClick}
      className="p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl hover:shadow-xs hover:border-slate-200 dark:hover:border-slate-750 transition-all group flex flex-col md:flex-row gap-6 cursor-pointer select-none text-left"
    >
      
      {/* Left Text Detail */}
      <div className="flex-1 flex flex-col justify-between order-2 md:order-1">
        <div>
          {/* Author Header */}
          <div className="flex items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2.5">
              <img
                src={article.authorAvatar}
                alt={article.authorName}
                className="w-7 h-7 rounded-full object-cover border border-slate-100 dark:border-slate-800"
              />
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-gray-100">
                  {article.authorName}
                </h4>
                <p className="text-[10px] text-slate-550 dark:text-slate-350 font-mono">
                  {formattedDate} • {article.readTime} min read
                </p>
              </div>
            </div>

            {/* Follow Button */}
            {currentUser && currentUser.id !== article.authorId && (
              <button
                onClick={(e) => onFollow(e, article.authorId)}
                className={`py-1 px-2.5 text-[10px] font-bold rounded-full transition-all duration-150 flex items-center gap-1 cursor-pointer ${
                  isFollowing
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20'
                    : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-950/50'
                }`}
              >
                {isFollowing ? (
                  <>
                    <UserMinus size={11} />
                    Following
                  </>
                ) : (
                  <>
                    <UserPlus size={11} />
                    Follow
                  </>
                )}
              </button>
            )}
          </div>

          {/* Title & Excerpt */}
          <div className="space-y-1.5 focus:outline-hidden">
            <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
              {article.title}
            </h2>
            {article.subtitle && (
              <h3 className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-250 line-clamp-1">
                {article.subtitle}
              </h3>
            )}
            <p className="text-xs text-slate-550 dark:text-slate-350 line-clamp-2 leading-relaxed">
              {article.summary}
            </p>
          </div>
        </div>

        {/* Metabar Footer */}
        <div className="flex items-center justify-between gap-4 mt-5 pt-3 border-t border-slate-50 dark:border-slate-850">
          <div className="flex items-center gap-2">
            {article.categories.map((cat, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-800 pointer-events-none"
              >
                {cat}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-3.5 text-slate-600 dark:text-slate-405">
            {/* View indicators */}
            <div className="flex items-center gap-1 text-[11px] font-mono select-none">
              <Eye size={12} />
              <span>{article.viewsCount || 0}</span>
            </div>

            {/* Like Toggle */}
            <button
              onClick={(e) => onLike(e, article.id)}
              className={`flex items-center gap-1 text-[11px] font-mono hover:text-rose-500 transition-colors cursor-pointer group/like ${
                isLiked ? 'text-rose-500 font-bold' : ''
              }`}
              title={isLiked ? 'Unlike article' : 'Like article'}
            >
              <Heart size={13} className={isLiked ? 'fill-rose-500 scale-110 text-rose-500' : 'group-hover/like:scale-110'} />
              <span>{article.likes.length}</span>
            </button>

            {/* Bookmark Toggle */}
            <button
              onClick={(e) => onBookmark(e, article.id)}
              className={`hover:text-amber-500 transition-colors cursor-pointer group/book ${
                isBookmarked ? 'text-amber-500' : ''
              }`}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark for later'}
            >
              <Bookmark size={13} className={isBookmarked ? 'fill-amber-500 scale-110 text-amber-500' : 'group-hover/book:scale-110'} />
            </button>
          </div>
        </div>

      </div>

      {/* Right Thumbnail Image */}
      {article.featuredImage && (
        <div className="w-full md:w-44 h-40 md:h-full order-1 md:order-2 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 relative self-stretch">
          <img
            src={article.featuredImage}
            alt="Feature crop"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      )}

    </article>
  );
}
