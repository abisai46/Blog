import React, { useState } from 'react';
import { Mail, ArrowRight, CheckCircle } from 'lucide-react';
import api from '../lib/api';

export default function NewsletterBox() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid email address.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.subscribeNewsletter(email.trim());
      setSubscribed(true);
      setEmail('');
    } catch (err: any) {
      setError(err.message || 'Subscription failed. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="newsletter-subscription-box" className="p-6 sm:p-8 bg-slate-900 text-white rounded-2xl border border-slate-800 text-left relative overflow-hidden select-none shadow-md mt-12 mb-6">
      
      {/* Background visual graphics */}
      <div className="absolute inset-y-0 right-0 w-1/3 opacity-5 hidden sm:block">
        <svg fill="currentColor" viewBox="0 0 100 100" className="w-full h-full text-white">
          <circle cx="50" cy="50" r="40" />
        </svg>
      </div>

      <div className="max-w-xl space-y-4">
        <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-800 text-slate-300 uppercase tracking-widest font-mono">
          Monthly Digest Channels
        </span>

        <h2 className="font-serif text-xl sm:text-2xl font-black text-white tracking-tight leading-snug">
          Subscribe to our Newsletter
        </h2>

        <p className="text-xs sm:text-sm text-slate-350 leading-relaxed text-pretty">
          Join our mailing database of over 14,000 developers, creators, and designers. Unpack articles on modern artificial intelligence, minimalist typography guidelines, coding practices, and business architectures.
        </p>

        {subscribed ? (
          <div className="flex items-center gap-2 p-3.5 rounded-lg bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 text-xs animate-pulse">
            <CheckCircle size={16} />
            <span className="font-bold">You are enrolled! Check your mail inbox for your first digest.</span>
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500">
                  <Mail size={15} />
                </span>
                <input
                  type="email"
                  id="newsletter-email-input"
                  placeholder="Enter your email address..."
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 focus:outline-hidden focus:border-slate-600 text-xs text-slate-100 placeholder:text-slate-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                id="newsletter-submit-btn"
                className="py-2.5 px-5 font-bold text-xs text-slate-900 bg-white hover:bg-slate-100 focus:ring-4 focus:ring-slate-800 rounded-lg shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0 select-none text-nowrap"
              >
                <span>{loading ? 'Subscribing...' : 'Enroll Digest'}</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {error && (
              <p className="text-[11px] text-red-400 select-all font-semibold pt-1">
                {error}
              </p>
            )}
          </form>
        )}
      </div>

    </div>
  );
}
