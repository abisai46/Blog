import { useState, useEffect, useRef } from 'react';
import { Bold, Italic, Heading1, Heading2, Quote, Code, Link, List, Eye, Edit3, Image, Save, Globe, AlertCircle, ArrowLeft, Sparkles, Loader2 } from 'lucide-react';
import api from '../lib/api';
import { Article, ArticleStatus } from '../types';

interface RichTextEditorProps {
  articleId?: string; // Optional: if provided, we are editing an existing article
  onClose: () => void;
  onSuccess: (slug: string) => void;
}

const FEATURE_PRESET_IMAGES = [
  { name: 'Neural Networks', url: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&q=80&w=800' },
  { name: 'Hardware Circuit', url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800' },
  { name: 'Code Minimal', url: 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&q=80&w=800' },
  { name: 'Vintage Pen', url: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=800' },
  { name: 'Zen Meditation', url: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800' }
];

export default function RichTextEditor({ articleId, onClose, onSuccess }: RichTextEditorProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Technology');
  const [tagsInput, setTagsInput] = useState('');
  const [featuredImage, setFeaturedImage] = useState(FEATURE_PRESET_IMAGES[0].url);

  // Status & states
  const [article, setArticle] = useState<Article | null>(null);
  const [previewMode, setPreviewMode] = useState<boolean>(false);
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [suggestingTags, setSuggestingTags] = useState(false);

  const contentRef = useRef<HTMLTextAreaElement>(null);
  const stateRef = useRef({ title, subtitle, content, selectedCategory, tagsInput, featuredImage, articleId: article?.id });

  // Update ref state to keep autosave timer updated with latest state values
  useEffect(() => {
    stateRef.current = { title, subtitle, content, selectedCategory, tagsInput, featuredImage, articleId: article?.id };
  }, [title, subtitle, content, selectedCategory, tagsInput, featuredImage, article?.id]);

  // Loading existing article if we are editing
  useEffect(() => {
    async function loadArticle() {
      if (!articleId) return;
      try {
        const fullList = await api.getMyArticles();
        const found = fullList.find(a => a.id === articleId);
        if (found) {
          setArticle(found);
          setTitle(found.title);
          setSubtitle(found.subtitle || '');
          setContent(found.content);
          setSelectedCategory(found.categories[0] || 'Technology');
          setTagsInput(found.tags.join(', '));
          setFeaturedImage(found.featuredImage || FEATURE_PRESET_IMAGES[0].url);
        }
      } catch (err: any) {
        setError('Failed to fetch selected article source.');
      }
    }
    loadArticle();
  }, [articleId]);

  // Autosave Draft Functionality: Trigger every 8 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      const state = stateRef.current;
      // Only outline save if we have at least a Title and some Content
      if (!state.title.trim() || !state.content.trim()) return;

      setAutosaveStatus('saving');
      try {
        const splitTags = state.tagsInput
          .split(',')
          .map(t => t.trim())
          .filter(t => t.length > 0);

        if (state.articleId) {
          // Put update to existing draft
          const updated = await api.updateArticle(state.articleId, {
            title: state.title,
            subtitle: state.subtitle,
            content: state.content,
            categories: [state.selectedCategory],
            tags: splitTags,
            featuredImage: state.featuredImage,
            status: 'draft' // keep as draft in auto-save
          });
          setArticle(updated);
        } else {
          // Post creation of new draft
          const created = await api.createArticle({
            title: state.title,
            subtitle: state.subtitle,
            content: state.content,
            categories: [state.selectedCategory],
            tags: splitTags,
            featuredImage: state.featuredImage,
            status: 'draft'
          });
          setArticle(created);
        }
        setAutosaveStatus('saved');
      } catch (err) {
        console.error('Autosave failure:', err);
        setAutosaveStatus('failed');
      }
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  const handleInsertPlaceholder = (prefix: string, suffix = '') => {
    const textarea = contentRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const originalText = textarea.value;

    const selectedText = originalText.substring(start, end);
    const replacement = prefix + (selectedText || 'text') + suffix;

    setContent(
      originalText.substring(0, start) +
      replacement +
      originalText.substring(end)
    );

    // Focus & readjust text cursor
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + (selectedText || 'text').length);
    }, 50);
  };

  const handleSuggestTags = async () => {
    setError('');
    if (!content.trim()) {
      setError('Please write some content in the article first so the AI has text to analyze.');
      return;
    }
    setSuggestingTags(true);
    try {
      const response = await api.suggestTags(title, content);
      if (response && Array.isArray(response.tags) && response.tags.length > 0) {
        setTagsInput(response.tags.join(', '));
      } else {
        setError('AI could not recommend any relevant tags for this article content.');
      }
    } catch (err: any) {
      console.error('Suggest tags error:', err);
      setError(err.message || 'Failed to suggest tags using AI. Make sure the Gemini API key is configured.');
    } finally {
      setSuggestingTags(false);
    }
  };

  const handlePublish = async (status: ArticleStatus) => {
    setError('');
    if (!title.trim()) {
      setError('A title is required to publish this article.');
      return;
    }
    if (!content.trim()) {
      setError('You must write some body content in the article to save it.');
      return;
    }

    setSubmitting(true);
    try {
      const splitTags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      let finalArticle: Article;
      if (article?.id) {
        finalArticle = await api.updateArticle(article.id, {
          title: title.trim(),
          subtitle: subtitle.trim(),
          content: content.trim(),
          categories: [selectedCategory],
          tags: splitTags,
          featuredImage: featuredImage,
          status: status
        });
      } else {
        finalArticle = await api.createArticle({
          title: title.trim(),
          subtitle: subtitle.trim(),
          content: content.trim(),
          categories: [selectedCategory],
          tags: splitTags,
          featuredImage: featuredImage,
          status: status
        });
      }

      onSuccess(finalArticle.slug);
    } catch (err: any) {
      setError(err.message || 'Failed to submit article');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="editor-layout" className="max-w-5xl mx-auto px-4 py-6 text-left">
      
      {/* Top Header Controls bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800 mb-6">
        
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer text-slate-500 hover:text-slate-900"
            title="Go Back"
          >
            <ArrowLeft size={16} />
          </button>
          
          <div>
            <h1 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
              {articleId ? 'Edit Article' : 'Draft a New Story'}
            </h1>
            
            {/* Embedded Autosave Status bubble */}
            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] font-mono">
              <span className={`w-2 h-2 rounded-full ${
                autosaveStatus === 'saving' ? 'bg-amber-400 animate-ping' :
                autosaveStatus === 'saved' ? 'bg-emerald-500' :
                autosaveStatus === 'failed' ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-700'
              }`} />
              <span className="text-slate-400 dark:text-slate-500">
                {autosaveStatus === 'idle' && 'Draft changes monitored'}
                {autosaveStatus === 'saving' && 'Saving draft changes...'}
                {autosaveStatus === 'saved' && 'Draft autosaved securely'}
                {autosaveStatus === 'failed' && 'Autosave pipeline failed'}
              </span>
            </div>
          </div>
        </div>

        {/* Buttons Deck */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode toggle */}
          <button
            onClick={() => setPreviewMode(!previewMode)}
            className="py-1.5 px-3 rounded-lg text-xs font-semibold bg-slate-50 border border-slate-200 dark:bg-slate-950 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            {previewMode ? (
              <>
                <Edit3 size={13} />
                <span>Editor</span>
              </>
            ) : (
              <>
                <Eye size={13} />
                <span>Live Preview</span>
              </>
            )}
          </button>

          {/* Save Draft */}
          <button
            onClick={() => handlePublish('draft')}
            disabled={submitting}
            className="py-1.5 px-3.5 text-xs font-semibold rounded-lg bg-orange-50 dark:bg-orange-950/20 text-orange-655 hover:bg-orange-100/70 border border-orange-200/50 cursor-pointer disabled:opacity-50"
          >
            <span className="flex items-center gap-1">
              <Save size={13} />
              Save Draft
            </span>
          </button>

          {/* Publish */}
          <button
            onClick={() => handlePublish('published')}
            disabled={submitting}
            id="editor-publish-btn"
            className="py-1.5 px-4 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-650 text-white flex items-center gap-1 cursor-pointer shadow-sm disabled:opacity-50"
          >
            <Globe size={13} />
            <span>Publish Live</span>
          </button>
        </div>

      </div>

      {error && (
        <div className="flex items-center gap-2 p-3.5 mb-6 rounded-lg bg-red-50 dark:bg-red-950/20 border border-red-150 dark:border-red-900/30 text-red-700 dark:text-red-300 text-xs">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Editor Main Content wrapper */}
      {!previewMode ? (
        <div id="editor-sheet" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Writing Column */}
          <div className="lg:col-span-2 space-y-4">
            
            {/* Tiny text Formatting Bar */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg select-none">
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('**', '**')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                title="Bold"
              >
                <Bold size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('*', '*')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                title="Italic"
              >
                <Italic size={13} />
              </button>
              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('### ', '')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                title="Heading 1"
              >
                <Heading1 size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('#### ', '')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                title="Heading 2"
              >
                <Heading2 size={13} />
              </button>
              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('> ', '')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-500 hover:text-slate-805 dark:hover:text-white cursor-pointer transition-colors"
                title="Blockquote"
              >
                <Quote size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('```typescript\n', '\n```')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-500 hover:text-slate-850 dark:hover:text-white cursor-pointer transition-colors"
                title="Code Block"
              >
                <Code size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('* ', '')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-905 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                title="Bullet List"
              >
                <List size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('[title](', ')')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-505 hover:text-slate-800 dark:hover:text-white cursor-pointer transition-colors"
                title="Hyperlink"
              >
                <Link size={13} />
              </button>
              <button
                type="button"
                onClick={() => handleInsertPlaceholder('![caption](', ')')}
                className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-900 text-slate-500 hover:text-slate-808 dark:hover:text-white cursor-pointer transition-colors flex items-center gap-1.5"
                title="Embed Image"
              >
                <Image size={13} />
                <span className="text-[10px] uppercase font-bold text-slate-400">Embed Pic</span>
              </button>
            </div>

            {/* Inputs blocks */}
            <div className="space-y-3">
              <input
                type="text"
                id="editor-title-input"
                placeholder="Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full font-serif text-2xl sm:text-3xl font-bold tracking-tight bg-transparent text-slate-900 dark:text-white border-b border-transparent focus:border-slate-100 dark:focus:border-slate-800 focus:outline-hidden py-1 placeholder:text-slate-350"
                required
              />

              <input
                type="text"
                id="editor-subtitle-input"
                placeholder="Subtitle or a brief hook description..."
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full text-sm font-medium bg-transparent text-slate-500 dark:text-slate-400 focus:outline-hidden py-1 placeholder:text-slate-400"
              />

              <textarea
                ref={contentRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                id="editor-body-textarea"
                placeholder="Tell your story... (markdown supported)"
                rows={14}
                className="w-full font-serif text-sm sm:text-base leading-relaxed text-slate-705 dark:text-gray-350 bg-transparent focus:outline-hidden resize-none py-2 placeholder:text-slate-400 h-[450px] no-scrollbar"
                required
              />
            </div>
          </div>

          {/* Right Parameters configuration bar */}
          <div className="space-y-6">
            
            {/* Category selection */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-150/50 dark:border-slate-800/60">
              <h3 className="block text-xs font-bold uppercase tracking-wider text-slate-505 dark:text-slate-400 mb-3">
                Classification Menu
              </h3>
              
              <div className="space-y-1.5 text-xs">
                <label className="block text-slate-500 dark:text-slate-415 mb-1 font-semibold">Primary Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800 text-slate-800 dark:text-white rounded-lg focus:outline-hidden focus:border-emerald-550"
                >
                  <option value="Technology">Technology</option>
                  <option value="Design">Design</option>
                  <option value="Software Engineering">Software Engineering</option>
                  <option value="Wellness">Wellness</option>
                  <option value="Productivity">Productivity</option>
                  <option value="Business">Business</option>
                </select>
              </div>

              {/* Tags system */}
              <div className="space-y-1.5 text-xs mt-4">
                <label className="block text-slate-500 dark:text-slate-415 mb-1 font-semibold">Keywords Tags</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. UX, Coding, Motivation"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    className="flex-1 p-2 bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800 text-slate-850 dark:text-white rounded-lg focus:outline-hidden text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleSuggestTags}
                    disabled={suggestingTags}
                    className="px-3 bg-emerald-50 hover:bg-emerald-100 disabled:bg-slate-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                    title="Let AI analyze the article and suggest relevant tags"
                  >
                    {suggestingTags ? (
                      <>
                        <Loader2 size={11} className="animate-spin text-emerald-600 dark:text-emerald-400" />
                        <span>AI...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles size={11} className="text-emerald-600 dark:text-emerald-400" />
                        <span>AI Suggest</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[10px] text-slate-405 dark:text-slate-500">
                  Separated by commas to structure article tags.
                </p>
              </div>
            </div>

            {/* Featured Image configuration */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-150/50 dark:border-slate-800/60 text-xs">
              <h3 className="block text-xs font-bold uppercase tracking-wider text-slate-505 dark:text-slate-400 mb-3">
                Featured Cover Image
              </h3>

              <div className="space-y-2">
                <label className="block text-slate-500 dark:text-slate-415 font-semibold">Cover Image URL</label>
                <input
                  type="text"
                  placeholder="Paste Unsplash image URL..."
                  value={featuredImage}
                  onChange={(e) => setFeaturedImage(e.target.value)}
                  className="w-full p-2 bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800 text-slate-850 dark:text-white rounded-lg focus:outline-hidden text-xs truncate"
                />
              </div>

              {/* Cover Image presets selector */}
              <div className="mt-4 space-y-1.5">
                <label className="block text-slate-400 font-medium">Free Presets Collections:</label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {FEATURE_PRESET_IMAGES.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setFeaturedImage(preset.url)}
                      className={`relative h-12 overflow-hidden rounded-lg group border cursor-pointer select-none ${
                        featuredImage === preset.url ? 'border-emerald-500 ring-2 ring-emerald-500/25' : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <img src={preset.url} alt={preset.name} className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform" />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center p-1">
                        <span className="text-[9px] font-bold text-white text-center truncate">{preset.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

          </div>

        </div>
      ) : (
        /* Markdown rendering container */
        <div id="editor-preview-window" className="prose dark:prose-invert max-w-3xl mx-auto py-4">
          {featuredImage && (
            <div className="w-full h-64 overflow-hidden rounded-2xl bg-slate-50 border border-slate-100 dark:border-slate-850 mb-7">
              <img src={featuredImage} alt="Cover preview" className="w-full h-full object-cover" />
            </div>
          )}

          <div className="space-y-2 pb-6 border-b border-slate-100 dark:border-slate-800">
            <span className="px-2.5 py-1 text-xs font-bold leading-none text-emerald-700 bg-emerald-50 rounded-full dark:bg-emerald-950/20 dark:text-emerald-450 uppercase">
              {selectedCategory}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 col-span-2 dark:text-white leading-tight">
              {title || 'Untitled Article Preview'}
            </h1>
            {subtitle && (
              <p className="text-base font-sans font-medium text-slate-500 dark:text-slate-415">
                {subtitle}
              </p>
            )}
          </div>

          <div className="font-serif text-slate-705 dark:text-gray-300 leading-relaxed text-sm sm:text-base whitespace-pre-line mt-6 space-y-4 max-h-[500px] overflow-y-auto pr-2 no-scrollbar">
            {content ? (
              // Basic render formatting of markdown preview
              content.split('\n\n').map((paragraph, index) => {
                if (paragraph.startsWith('### ')) {
                  return <h3 key={index} className="font-sans text-lg font-bold text-slate-955 dark:text-white mt-5 mb-2">{paragraph.replace('### ', '')}</h3>;
                }
                if (paragraph.startsWith('#### ')) {
                  return <h4 key={index} className="font-sans text-base font-bold text-slate-900 dark:text-white mt-4 mb-2">{paragraph.replace('#### ', '')}</h4>;
                }
                if (paragraph.startsWith('> ')) {
                  return (
                    <blockquote key={index} className="border-l-3 border-emerald-600 pl-4 py-1 italic text-slate-650 dark:text-slate-400 font-serif my-4">
                      {paragraph.replace('> ', '')}
                    </blockquote>
                  );
                }
                if (paragraph.startsWith('* ')) {
                  return (
                    <ul key={index} className="list-disc pl-5 text-sm space-y-1 my-3 font-sans">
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
              <p className="text-center italic text-slate-400 py-10">No body content written yet.</p>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
