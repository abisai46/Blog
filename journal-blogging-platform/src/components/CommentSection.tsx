import React, { useState, useEffect } from 'react';
import { Send, Trash2, MessageSquare, AlertCircle } from 'lucide-react';
import api from '../lib/api';
import { Comment, User } from '../types';

interface CommentSectionProps {
  articleId: string;
  currentUser: User | null;
  onOpenAuth: () => void;
  onCommentsCountChange?: (count: number) => void;
}

export default function CommentSection({
  articleId,
  currentUser,
  onOpenAuth,
  onCommentsCountChange,
}: CommentSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadComments = async () => {
    try {
      const list = await api.getComments(articleId);
      setComments(list);
      if (onCommentsCountChange) onCommentsCountChange(list.length);
    } catch (err: any) {
      console.error('Failed to load comments:', err);
    }
  };

  useEffect(() => {
    loadComments();
  }, [articleId]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !currentUser) return;

    setLoading(true);
    setError('');
    try {
      const comment = await api.postComment(articleId, newComment.trim());
      setComments((prev) => [comment, ...prev]);
      setNewComment('');
      if (onCommentsCountChange) {
        onCommentsCountChange(comments.length + 1);
      }
    } catch (err: any) {
      setError(err.message || 'Could not post your comment');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Are you sure you want to delete this comment?')) return;
    try {
      await api.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      if (onCommentsCountChange) {
        onCommentsCountChange(comments.length - 1);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to delete comment');
    }
  };

  return (
    <div id="comments-wrapper" className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2 mb-6">
        <MessageSquare size={19} className="text-slate-700 dark:text-slate-350" />
        <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
          Responses ({comments.length})
        </h3>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-3 mb-4 rounded-lg bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs border border-red-150 dark:border-red-900/30">
          <AlertCircle size={15} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Input Form */}
      {currentUser ? (
        <form onSubmit={handleSubmitComment} className="flex gap-3 mb-6 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-150 dark:border-slate-800">
          <img
            src={currentUser.avatar}
            alt={currentUser.displayName}
            className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-850 object-cover shrink-0"
          />
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              id="comment-input-field"
              placeholder="What are your thoughts on this story?..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="flex-1 text-xs py-2 bg-transparent text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden"
              required
            />
            <button
              type="submit"
              disabled={loading || !newComment.trim()}
              id="comment-add-btn"
              className="px-3.5 py-1.5 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 shadow-xs flex items-center gap-1 cursor-pointer disabled:opacity-40 shrink-0"
            >
              <Send size={11} />
              <span>Respond</span>
            </button>
          </div>
        </form>
      ) : (
        <div id="comments-auth-cta" className="p-4 mb-6 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
          Please{' '}
          <button
            onClick={onOpenAuth}
            className="text-emerald-600 dark:text-emerald-450 hover:underline font-semibold cursor-pointer"
          >
            log in
          </button>{' '}
          to join the conversation and publish a response.
        </div>
      )}

      {/* Responses List */}
      <div className="space-y-4 max-h-[400px] overflow-y-auto pr-1 no-scrollbar">
        {comments.length === 0 ? (
          <p className="text-center text-xs text-slate-405 dark:text-slate-500 py-6">
            No responses yet. Be the first to express your thoughts!
          </p>
        ) : (
          comments.map((comment) => {
            const isOwner = currentUser?.id === comment.authorId;
            const isAdmin = currentUser?.role === 'admin';
            const showDelete = isOwner || isAdmin;

            return (
              <div
                key={comment.id}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-50 dark:border-slate-850 hover:border-slate-100 dark:hover:border-slate-800 transition-colors flex gap-3 text-left"
              >
                <img
                  src={comment.authorAvatar}
                  alt={comment.authorName}
                  className="w-7 h-7 rounded-full border border-slate-100 dark:border-slate-850 object-cover shrink-0"
                />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-850 dark:text-gray-200">
                        {comment.authorName}
                      </h4>
                      <p className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">
                        {new Date(comment.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    {showDelete && (
                      <button
                        onClick={() => handleDeleteComment(comment.id)}
                        className="text-slate-400 hover:text-red-600 dark:text-slate-500 dark:hover:text-red-400 transition-colors p-1 rounded-sm cursor-pointer"
                        title="Delete response"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-650 dark:text-slate-350 leading-relaxed font-sans">
                    {comment.content}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
