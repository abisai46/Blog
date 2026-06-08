import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import jwt from 'jsonwebtoken';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import bcrypt from 'bcryptjs';
import { db } from './src/server/db.ts';

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'journal-blog-secret-key-2026';

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Extend Request interface for user payload
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    username: string;
    role: 'user' | 'admin';
  };
}

// Authentication Middleware
function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Authentication token required' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      res.status(403).json({ error: 'Token is invalid or expired' });
      return;
    }
    req.user = decoded as AuthRequest['user'];
    next();
  });
}

// Admin Role Check Middleware
function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator permissions required' });
    return;
  }
  next();
}

// ==================== AUTH ENTRIES ====================

// User Signup
app.post('/api/auth/signup', (req: Request, res: Response) => {
  try {
    const { email, username, displayName, password } = req.body;

    if (!email || !username || !displayName || !password) {
      res.status(400).json({ error: 'All signup fields are required.' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim().toLowerCase();

    if (db.getUserByEmail(trimmedEmail)) {
      res.status(400).json({ error: 'An account with this email already exists.' });
      return;
    }

    if (db.getUserByUsername(trimmedUsername)) {
      res.status(400).json({ error: 'This username is already taken.' });
      return;
    }

    const newUser = db.createUser(trimmedEmail, trimmedUsername, displayName, password);
    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, username: newUser.username, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({ user: newUser, token });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Failed to create user account' });
  }
});

// User Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { emailOrUsername, password } = req.body;

    if (!emailOrUsername || !password) {
      res.status(400).json({ error: 'Credentials and password are required' });
      return;
    }

    const ident = emailOrUsername.trim();
    let user = db.getUserByEmail(ident);
    if (!user) {
      user = db.getUserByUsername(ident);
    }

    if (!user) {
      res.status(401).json({ error: 'Invalid identifier or password' });
      return;
    }

    const hash = db.getUserPasswordHash(user.id);
    if (!hash || !bcrypt.compareSync(password, hash)) {
      res.status(401).json({ error: 'Invalid identifier or password' });
      return;
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ user, token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Could not execute authentication' });
  }
});

// Fetch current user details
app.get('/api/auth/me', authenticateToken, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const user = db.getUserById(req.user.id);
  if (!user) {
    res.status(404).json({ error: 'Current user data cannot be found' });
    return;
  }
  res.json({ user });
});

// ==================== ARTICLES ENDPOINTS ====================

// Get Public Articles
app.get('/api/articles', (req: Request, res: Response) => {
  try {
    const { status, category, tag, search, authorId } = req.query;
    
    // Default to published unless requested, which would require auth (handled in filter)
    let list = db.getArticles();

    // Filtering by status
    if (status === 'draft') {
      res.status(400).json({ error: 'Viewing drafts is restricted' });
      return;
    }
    
    // Always default to published articles for public endpoints
    list = list.filter(a => a.status === 'published');

    if (authorId) {
      list = list.filter(a => a.authorId === authorId);
    }

    if (category) {
      list = list.filter(a => 
        a.categories.some(cat => cat.toLowerCase() === (category as string).toLowerCase())
      );
    }

    if (tag) {
      list = list.filter(a => 
        a.tags.some(t => t.toLowerCase() === (tag as string).toLowerCase())
      );
    }

    if (search) {
      const q = (search as string).toLowerCase();
      list = list.filter(a => 
        a.title.toLowerCase().includes(q) || 
        a.summary.toLowerCase().includes(q) || 
        (a.subtitle && a.subtitle.toLowerCase().includes(q)) ||
        a.content.toLowerCase().includes(q)
      );
    }

    // Sort by most recent published date
    list = list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json(list);
  } catch (error) {
    console.error('Fetch articles error:', error);
    res.status(500).json({ error: 'Failed to retrieve articles' });
  }
});

// Get Current User's Personal Articles (published and drafts combined)
app.get('/api/my/articles', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const list = db.getArticles().filter(a => a.authorId === req.user!.id);
    // Sort by recent
    list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Failed to retrieve your articles' });
  }
});

// Get Article by Slug
app.get('/api/articles/by-slug/:slug', (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const article = db.getArticleBySlug(slug);

    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    // If it's a draft, make sure only the author or admin can view it
    if (article.status === 'draft') {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];
      if (!token) {
        res.status(403).json({ error: 'This article is a draft and requires authorization' });
        return;
      }
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as any;
        if (article.authorId !== decoded.id && decoded.role !== 'admin') {
          res.status(403).json({ error: 'This article is a private draft' });
          return;
        }
      } catch (err) {
        res.status(403).json({ error: 'Invalid credentials to view drafts' });
        return;
      }
    }

    // Increment public views
    db.incrementViews(slug);

    res.json(article);
  } catch (error) {
    console.error('Get article error:', error);
    res.status(500).json({ error: 'Failed to retrieve article details' });
  }
});

// Create Article / Draft
app.post('/api/articles', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { title, subtitle, content, categories, tags, status, featuredImage, summary } = req.body;

    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required to write an article.' });
      return;
    }

    const newArticle = db.createArticle(req.user.id, {
      title,
      subtitle,
      content,
      categories: categories || ['Technology'],
      tags: tags || [],
      status: status || 'draft',
      featuredImage,
      summary
    });

    res.status(201).json(newArticle);
  } catch (error) {
    console.error('Create article error:', error);
    res.status(500).json({ error: 'Failed to create article' });
  }
});

// Update Article (supports auto-save)
app.put('/api/articles/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { id } = req.params;
    const payload = req.body;

    const updated = db.updateArticle(id, req.user.id, req.user.role, payload);
    res.json(updated);
  } catch (error: any) {
    console.error('Update article error:', error);
    res.status(error.message.includes('Unauthorized') ? 403 : 400).json({ error: error.message });
  }
});

// Delete Article
app.delete('/api/articles/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { id } = req.params;

    const success = db.deleteArticle(id, req.user.id, req.user.role);
    if (!success) {
      res.status(404).json({ error: 'Article was not found' });
      return;
    }
    res.json({ message: 'Article deleted successfully' });
  } catch (error: any) {
    console.error('Delete article error:', error);
    res.status(403).json({ error: error.message });
  }
});

// ==================== GEMINI AI ENDPOINTS ====================

// AI Tag Suggestions via Gemini API
app.post('/api/gemini/suggest-tags', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { title, content } = req.body;
    if (!content || !content.trim()) {
      res.status(400).json({ error: 'Article body content is required to make suggestions.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(400).json({ error: 'Gemini API key is not configured in environment secrets.' });
      return;
    }

    // Lazy initialization of the Gemini Client
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const userPrompt = `Analyze the article title and content below, and suggest 3 to 5 highly relevant, specific, professional indexing keywords or tags (e.g., "React", "StateManagement", "CleanCode", "Productivity", "Wellness", "SleepTech"). Return them as a flat array of strings.

Article Title: "${title || 'Untitled'}"
Article Content:
${content}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: userPrompt,
      config: {
        systemInstruction: "You are an expert content categorization engine that suggests precise, SEO-friendly, professional, concise text tags for blogs and research journals.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.STRING
          },
          description: "An array of 3 to 5 relevant keyword strings for organizing the blog post"
        }
      }
    });

    const outputText = response.text;
    if (!outputText) {
      throw new Error("No suggestion text response received from AI model.");
    }

    const tags = JSON.parse(outputText.trim());
    res.json({ tags });
  } catch (error: any) {
    console.error('AI Suggest tags error:', error);
    res.status(500).json({ error: error.message || 'Failed to suggest tags using AI' });
  }
});

// AI Profile Banner Generation via Gemini API
app.post('/api/gemini/generate-banner', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { prompt } = req.body;
    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: 'A search topic or visual prompt is required to generate a banner.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(400).json({ error: 'Gemini API key is not configured in environment secrets.' });
      return;
    }

    // Lazy initialization of the Gemini Client
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const userPrompt = `Develop a highly refined, premium, high-resolution aesthetic search query for Unsplash photography based on the user's prompt. 
Transform the user's plain input: "${prompt}" into a search keyword set (e.g., "minimal-nordic-workspace-desk-plants" or "vibrant-tokyo-cyberpunk-streets" or "neutral-terracotta-abstract-painting"). 
Also, select a highly matching fallback background color hex code, and generate a brief, elegant title describing this design style.

Return the result strictly as a JSON object matching this schema:
{
  "unsplashKeywords": "string, refined hyphen-separated keywords for looking up an image",
  "styleTitle": "string, beautiful 2-4 word theme label",
  "colorHex": "string, hex color code including #"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: userPrompt,
      config: {
        systemInstruction: "You are a professional visual design director and digital stylist who translates user aesthetic preferences into highly targeted, breathtaking Unsplash image search query parameters.",
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            unsplashKeywords: {
              type: Type.STRING,
              description: "Refined, precise keywords for Unsplash search lookup (e.g. 'calm-green-forest-sunbeams')"
            },
            styleTitle: {
              type: Type.STRING,
              description: "An elegant, descriptive 2-4 word title for this visual style"
            },
            colorHex: {
              type: Type.STRING,
              description: "A matching background tone/color hex code for placeholder or loading states"
            }
          },
          required: ["unsplashKeywords", "styleTitle", "colorHex"]
        }
      }
    });

    const outputText = response.text;
    if (!outputText) {
      throw new Error("No response received from the Gemini AI artist.");
    }

    const data = JSON.parse(outputText.trim());
    // Construct the direct source URL from high resolution unsplash source
    const bannerUrl = `https://images.unsplash.com/featured/1200x400/?${encodeURIComponent(data.unsplashKeywords)}`;

    res.json({
      bannerUrl,
      styleTitle: data.styleTitle,
      colorHex: data.colorHex
    });
  } catch (error: any) {
    console.error('AI generate banner error:', error);
    res.status(500).json({ error: error.message || 'Failed to craft AI profile banner' });
  }
});

// ==================== INTERACTIVITY APIs ====================

// Like or Unlike Article
app.post('/api/articles/:id/like', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { id } = req.params;
    const result = db.toggleLike(id, req.user.id);
    res.json(result);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// Bookmark/Unbookmark Article
app.post('/api/articles/:id/bookmark', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { id } = req.params;
    const bookmarked = db.toggleBookmark(id, req.user.id);
    res.json({ bookmarked });
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// Follow/Unfollow Author
app.post('/api/authors/:id/follow', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { id } = req.params;
    if (id === req.user.id) {
      res.status(400).json({ error: 'You are not allowed to follow yourself.' });
      return;
    }
    const result = db.toggleFollow(id, req.user.id);
    res.json(result);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// ==================== COMMENTS ENDPOINTS ====================

// Fetch Comments for an Article
app.get('/api/articles/:articleId/comments', (req: Request, res: Response) => {
  try {
    const { articleId } = req.params;
    const list = db.getCommentsForArticle(articleId);
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: 'Could not fetch comments' });
  }
});

// Publish a Comment
app.post('/api/articles/:articleId/comments', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { articleId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      res.status(400).json({ error: 'Comment body cannot be blank' });
      return;
    }

    const comment = db.createComment(articleId, req.user.id, content.trim());
    res.status(201).json(comment);
  } catch (error: any) {
    res.status(404).json({ error: error.message });
  }
});

// Delete a Comment
app.delete('/api/comments/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { id } = req.params;

    const success = db.deleteComment(id, req.user.id, req.user.role);
    if (!success) {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }
    res.json({ message: 'Comment was deleted successfully' });
  } catch (error: any) {
    res.status(403).json({ error: error.message });
  }
});

// ==================== AUTHOR PROFILES ====================

// Fetch profile of an author (by ID or Username)
app.get('/api/authors/:idOrUsername', (req: Request, res: Response) => {
  try {
    const { idOrUsername } = req.params;
    let author = db.getUserById(idOrUsername);
    if (!author) {
      author = db.getUserByUsername(idOrUsername);
    }

    if (!author) {
      res.status(404).json({ error: 'Author profile not found' });
      return;
    }

    // List of public published articles written by this author
    const articles = db.getArticles('published').filter(a => a.authorId === author!.id);

    // Filter bookmarks that are published
    const bookmarkedArticles = db.getArticles('published').filter(a => 
      author!.bookmarks.includes(a.id)
    );

    res.json({
      author: {
        id: author.id,
        username: author.username,
        displayName: author.displayName,
        bio: author.bio,
        avatar: author.avatar,
        role: author.role,
        socialLinks: author.socialLinks,
        followersCount: author.followersCount,
        followingCount: author.followingCount,
        createdAt: author.createdAt
      },
      articles,
      bookmarkedArticles
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to access author portfolio' });
  }
});

// Update profile details
app.put('/api/authors/profile', authenticateToken, (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return;
    const { displayName, bio, avatar, socialLinks, banner } = req.body;

    const updatedUser = db.updateUserProfile(req.user.id, {
      displayName,
      bio,
      avatar,
      socialLinks,
      banner
    });

    res.json(updatedUser);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ==================== NEWSLETTER DECK ====================

app.post('/api/newsletter/subscribe', (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email || !email.includes('@')) {
      res.status(400).json({ error: 'Provide a valid email address.' });
      return;
    }

    const sub = db.addSubscription(email);
    res.json({ message: 'Successfully subscribed to the newsletter!', subscriber: sub });
  } catch (error) {
    res.status(500).json({ error: 'Failed to enroll subscriber' });
  }
});

// ==================== ADMINISTRATIVE APIs ====================

// Fetch dashboard stats (admin-only)
app.get('/api/admin/stats', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const stats = db.getStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to group data analytics' });
  }
});

// Fetch user profile lists for management
app.get('/api/admin/users', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const users = db.getUsers().map(u => ({
      id: u.id,
      email: u.email,
      username: u.username,
      displayName: u.displayName,
      role: u.role,
      followersCount: u.followersCount,
      createdAt: u.createdAt
    }));
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list user registrations' });
  }
});

// Delete user (along with their articles)
app.delete('/api/admin/users/:userId', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;
    
    if (userId === req.user!.id) {
      res.status(400).json({ error: 'You cannot self-terminate an admin account' });
      return;
    }

    const deleted = db.deleteUser(userId);
    if (!deleted) {
      res.status(404).json({ error: 'User does not exist' });
      return;
    }

    res.json({ message: 'User and all published materials were purged successfully.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to complete purge request' });
  }
});

// Fetch subscriber list
app.get('/api/admin/subscribers', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    res.json(db.getNewsletterSubscribers());
  } catch (error) {
    res.status(500).json({ error: 'Failed to access newsletter base' });
  }
});

// Articles Moderation: Force-change category, tags or purge
app.put('/api/admin/articles/:id/moderate', authenticateToken, requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { status, title, categories } = req.body;
    const article = db.getArticleById(id);

    if (!article) {
      res.status(404).json({ error: 'Article not found' });
      return;
    }

    const updated = db.updateArticle(id, article.authorId, 'admin', {
      status,
      title,
      categories
    });

    res.json({ message: 'Article moderation completed', article: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ==================== STATIC INDEX FALLBACKS ====================

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Blogging server started on http://localhost:${PORT} with NODE_ENV=${process.env.NODE_ENV}`);
  });
}

startServer();
