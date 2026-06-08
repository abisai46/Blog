import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { User, Article, Comment, NewsletterSubscriber, DashboardStats, UserRole, ArticleStatus } from '../types';

const DB_FILE = path.join(process.cwd(), 'database.json');

interface DatabaseSchema {
  users: User[];
  passwordHashes: Record<string, string>; // userId -> passwordHash
  articles: Article[];
  comments: Comment[];
  subscribers: NewsletterSubscriber[];
}

const DEFAULT_AVATARS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', // Sarah
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200', // Alex
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200', // Maya
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=200'  // Abinash
];

const DEFAULT_IMAGES = [
  'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&q=80&w=800', // AI
  'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800', // Cyber Security
  'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&q=80&w=800', // Web Design
  'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=800', // Writing
  'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=800', // Wellness
];

// Helper to generate reading time
function calculateReadingTime(content: string): number {
  const wordsPerMinute = 200;
  const words = content.trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / wordsPerMinute));
}

// Generate URL slug from title
export function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getInitialDatabase(): DatabaseSchema {
  const salt = bcrypt.genSaltSync(10);
  const user1Id = 'u1';
  const user2Id = 'u2';
  const adminId = 'u-admin';

  const users: User[] = [
    {
      id: adminId,
      email: 'abinash.g.2024@rkmshome.org',
      username: 'abinash_g',
      displayName: 'Abinash G.',
      bio: 'Lead Writer and Admin of the Blogging Platform. Software engineer, design enthusiast, and educator.',
      avatar: DEFAULT_AVATARS[3],
      role: 'admin',
      socialLinks: { twitter: 'twitter.com/abinash', github: 'github.com/abinash', linkedin: 'linkedin.com/in/abinash' },
      followersCount: 1420,
      followingCount: 310,
      bookmarks: ['a1'],
      following: [user1Id],
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: user1Id,
      email: 'sarah.j@example.com',
      username: 'sarah_jenkins',
      displayName: 'Sarah Jenkins',
      bio: 'Tech journalist covering the intersection of AI, cognitive science, and human behavior. Creative Director.',
      avatar: DEFAULT_AVATARS[0],
      role: 'user',
      socialLinks: { twitter: 'twitter.com/sarah', website: 'sarahj.me' },
      followersCount: 940,
      followingCount: 180,
      bookmarks: [],
      following: [],
      createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: user2Id,
      email: 'alex.r@example.com',
      username: 'alex_rivera',
      displayName: 'Alex Rivera',
      bio: 'Fullstack Software Architect. Writing deep-dives on React, Node.js development, and microservices.',
      avatar: DEFAULT_AVATARS[1],
      role: 'user',
      socialLinks: { github: 'github.com/alexrivera' },
      followersCount: 520,
      followingCount: 95,
      bookmarks: [],
      following: [],
      createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  const passwordHashes: Record<string, string> = {
    [adminId]: bcrypt.hashSync('admin123', salt),
    [user1Id]: bcrypt.hashSync('writer123', salt),
    [user2Id]: bcrypt.hashSync('coder123', salt)
  };

  const articles: Article[] = [
    {
      id: 'a-emma',
      slug: 'emma-mattress-better-sleep-better-comfort',
      title: 'Emma Mattress: Better Sleep, Better Comfort',
      subtitle: 'Emma Mattress is one of the world\'s leading sleep brands, known for its comfort, innovation, and quality.',
      content: `Emma Mattress is one of the world's leading sleep brands, known for its comfort, innovation, and quality.

### Key Highlights of Emma Mattress

* Founded in 2015 in Frankfurt, Germany.
* Started with a mission to help people achieve better sleep.
* Offers a 100-night free trial for customers.
* Provides a 15-year warranty on selected mattresses.
* Available in 25+ online markets worldwide.
* Operates 25+ Emma stores across Europe.

### Why Choose Emma Mattress?

#### ✅ Superior Comfort

Emma mattresses are designed to provide excellent support and pressure relief for a comfortable night's sleep.

#### ✅ 100-Night Free Trial

Customers can try the mattress at home and decide if it suits their needs.

#### ✅ Long-Term Warranty

A 15-year warranty ensures durability and peace of mind.

#### ✅ Advanced Sleep Technology

Emma combines foam and spring technology to improve sleep quality and body support.

### Emma Hybrid Mattress Features

The Emma Hybrid Mattress includes six comfort layers:

1. Ultra-Dry Cover
2. Airgocell Foam
3. HALO Memory Foam
4. Aeroflex Springs
5. HRX Support Foam
6. Support Base Cover

These layers work together to provide:

* Better airflow
* Pressure relief
* Body support
* Reduced motion transfer

### Popular Emma Mattress Models

* Emma Original
* Emma Hybrid
* Emma Black
* Emma Wave II
* Emma Eden

### Current Offers

* Up to 55% OFF on selected mattresses.
* Additional savings through promotional or influencer codes.
* Premium comfort at attractive prices.

### Conclusion

Emma Mattress has grown from a German startup into a globally trusted sleep brand. With innovative mattress technology, a 100-night trial, and a 15-year warranty, Emma continues to help millions of people enjoy better sleep every night.`,
      summary: 'Discover how Emma Mattress combines advanced sleep tech, multi-layer comfort, and consumer-centric free trials to revolutionize sleep worldwide.',
      featuredImage: 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&q=80&w=800',
      authorId: adminId,
      authorName: 'Abinash G.',
      authorAvatar: DEFAULT_AVATARS[3],
      categories: ['Wellness', 'Productivity'],
      tags: ['Better Sleep', 'Emma Mattress', 'Wellness', 'Comfort'],
      status: 'published',
      readTime: 3,
      likes: [],
      viewsCount: 450,
      commentsCount: 0,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'a1',
      slug: 'the-future-of-generative-ai-from-prompts-to-agents',
      title: 'The Future of Generative AI: From Prompts to Autonomous Agents',
      subtitle: 'The paradigm is shifting from chatbots that answer questions to agents that accomplish complex workflows.',
      content: `### Introduction

We are currently witnessing the second wave of generative AI. Short, basic prompts that generate isolated responses are quickly becoming a thing of the past. The true power of next-generation artificial intelligence resides in **autonomous workflows** and **multi-agent systems**.

### Why Single Prompts Fail
Initially, we viewed AI as a direct conversational companion—you ask a question, and it answers. However, real-world tasks are highly complex, multi-phased, and require constant evaluation. Asking a chatbot to "build an online shop" fails because it lacks:
* State management and planning
* Native testing loops
* Error-correcting strategies

> "The difference between traditional Large Language Models and Agentic Systems is the shift from single-step generation to iterative correction loop."

### Inside the Agentic Loop
An autonomous agent operates in a cyclical pattern of reasoning and action:
1. **Planning**: Decoupling a massive task into sequential smaller goals.
2. **Execution**: Running APIs, writing code, or loading documentation.
3. **Observation & Evaluation**: Compiling code, linting outputs, and catching run-time errors.
4. **Correction**: Updating the plan dynamically when a step fails.

\`\`\`typescript
interface IntelligentAgent {
  name: string;
  role: string;
  thinkAndAct(goal: string): Promise<ExecutionSummary>;
}
\`\`\`

### A New Developer Experience
Within tools like Google AI Studio, developers are moving towards co-creation. The AI is no longer a code autocompleter; it is a full-fledged agent capable of spinning up Express servers, running integration tests, and fixing bugs autonomously. This raises the leverage of individual creators to unprecedented heights.`,
      summary: 'An analytical deep dive into autonomous AI agents, multi-agent frameworks, and how the developer experience is shifting towards automated execution loops.',
      featuredImage: DEFAULT_IMAGES[0],
      authorId: user1Id,
      authorName: 'Sarah Jenkins',
      authorAvatar: DEFAULT_AVATARS[0],
      categories: ['Technology', 'AI'],
      tags: ['Artificial Intelligence', 'Software Engineering', 'Autonomous Agents'],
      status: 'published',
      readTime: calculateReadingTime('The paradigm is shifting... We are currently witnessing...'),
      likes: [adminId, user2Id],
      viewsCount: 1250,
      commentsCount: 2,
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'a2',
      slug: 'why-minimalist-design-wins-the-ux-war',
      title: 'Why Minimalist Design is the Secret to Absolute User Satisfaction',
      subtitle: 'True craftsmanship is not about adding features; it is about stripping away the non-essential components.',
      content: `### The Cult of Noise

Every day, we are bombarded by hyperactive interfaces, auto-playing video banners, floating notification drawers, and constant pop-ups demanding feedback. Modern product design has succumbed to feature-creep.

But why do websites like Pinterest, Google Search, and Apple maintain their absolute dominance and visual charm? Because they prioritize **negative space** and **architectural honesty**.

### The Psychology of Minimal Design
When a user opens a screen, they have a limited budget of cognitive energy. Every color shade, borders grid, and text category depletes that budget.
* **Low Visual Noise** decreases mental fatigue.
* **Typographic Hierarchy** establishes a natural reading flow.
* **White Space** channels focusing energy precisely to the main value offering.

> "Perfection is achieved, not when there is nothing more to add, but when there is nothing left to take away." — Antoine de Saint-Exupéry

### Practical Rules for Minimalist Web Aesthetics
1. **The 60-30-10 Color Rule**: 60% dominant light color (off-whites/slate backgrounds), 30% structural secondary color (deep charcoal), 10% high-contrast accent color (e.g., emerald green or deep royal blue).
2. **Decouple Spacing**: Avoid generic layouts. Use varying margin gaps to group elements logically.
3. **Typography First**: A gorgeous layout with beautiful Inter display lines paired with soft Lora serif reading columns creates an luxurious reading vibe. Only include icons when they are strictly informative.

### Conclusion
Minimalism is not about empty screens; it is about high-intensity focus. By reducing options, we amplify the quality of interactions.`,
      summary: 'Explore the psychological advantages of minimalist user interfaces and practical layout styling guidelines to build gorgeous, low-fatigue applications.',
      featuredImage: DEFAULT_IMAGES[2],
      authorId: adminId,
      authorName: 'Abinash G.',
      authorAvatar: DEFAULT_AVATARS[3],
      categories: ['Design', 'Productivity'],
      tags: ['UI/UX', 'Design Patterns', 'Minimalism'],
      status: 'published',
      readTime: 6,
      likes: [user1Id],
      viewsCount: 840,
      commentsCount: 1,
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'a3',
      slug: 'the-art-of-writing-code-for-humans',
      title: 'The Art of Writing Code for Humans, Not Compilers',
      subtitle: 'Any fool can write code that a computer understands. Good programmers write code that humans can understand.',
      content: `### The Compiler Doesn't Care

Computers do not care about your naming strategies, module separations, or code comments. A compiled executable is just zeroes and ones. 

As developers, we write files primarily for **other developers**—and our future selves. Clean code is a fundamental sign of professional respect to your teammates.

### Key Tenets of Human-Readable Code

#### 1. Self-Documenting Naming
Avoid abstract, cryptic contractions. Names should carry clear semantic weight.

\`\`\`typescript
// ❌ Cryptic
const d = fn(usr, true);

// ✅ Self-explanatory
const activatedUser = activateUserAccount(userProfile);
\`\`\`

#### 2. Functions Should Do One Thing Very Well
If a function parses a CSV, validates emails, saves to MongoDB, AND schedules an email alert, it violates the Single Responsibility Principle. Split them:

\`\`\`typescript
async function handleUserUpload(filePath: string) {
  const parsedData = await parseCSV(filePath);
  const validUsers = filterValidEmails(parsedData);
  await saveUsersToDatabase(validUsers);
}
\`\`\`

#### 3. Avoid Cleverness
Many developers use complex nested turnaries, heavy bitwise operations, or intricate inline arrow combinations just to save three lines of code. Clever code is difficult to debug and maintain. Choose clarity over clever tricks.

### Summary
Write code so clearly that a junior engineer can read it like a novel. Elegant abstractions, defensive comments only where design decisions warrant explaining, and uniform formatting make codebase development highly rewarding.`,
      summary: 'Principles of clean code, naming conventions, functions composition, and why readability is the most critical metric of software projects.',
      featuredImage: DEFAULT_IMAGES[1],
      authorId: user2Id,
      authorName: 'Alex Rivera',
      authorAvatar: DEFAULT_AVATARS[1],
      categories: ['Software Engineering'],
      tags: ['Clean Code', 'TypeScript', 'Web Development'],
      status: 'published',
      readTime: 4,
      likes: [adminId],
      viewsCount: 620,
      commentsCount: 1,
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
    }
  ];

  const comments: Comment[] = [
    {
      id: 'c1',
      articleId: 'a1',
      authorId: adminId,
      authorName: 'Abinash G.',
      authorAvatar: DEFAULT_AVATARS[3],
      content: 'Absolutely agree, Sarah! The transition from simply talking to prompting agents that can use files and run builds is transforming how we construct products.',
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'c2',
      articleId: 'a1',
      authorId: 'u2',
      authorName: 'Alex Rivera',
      authorAvatar: DEFAULT_AVATARS[1],
      content: 'Having state planning in agents is indeed the crucial component. Excellent summary, looking forward to where this paradigm goes!',
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'c3',
      articleId: 'a2',
      authorId: 'u1',
      authorName: 'Sarah Jenkins',
      authorAvatar: DEFAULT_AVATARS[0],
      content: 'Antoine de Saint-Exupéry quote is perfect here! This platform is a great example of implementing minimalism.',
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: 'c4',
      articleId: 'a3',
      authorId: adminId,
      authorName: 'Abinash G.',
      authorAvatar: DEFAULT_AVATARS[3],
      content: 'This list is super valuable, Alex. The clever code argument is so true. I always prefer 10 lines of readable code over 2 lines of unreadable magic.',
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
    }
  ];

  const subscribers: NewsletterSubscriber[] = [
    { id: 's1', email: 'newsletter@partner.com', subscribedAt: new Date().toISOString() }
  ];

  return { users, passwordHashes, articles, comments, subscribers };
}

export class DBService {
  private data: DatabaseSchema;

  constructor() {
    this.data = getInitialDatabase();
    this.initDatabase();
  }

  private initDatabase() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(raw);
        console.log('Database loaded successfully from file.');
      } else {
        this.save();
        console.log('Database initialized with default seeded content.');
      }
    } catch (err) {
      console.error('Error loading database file. Initializing defaults.', err);
      this.data = getInitialDatabase();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save database file:', err);
    }
  }

  // Users Auth Methods
  getUsers(): User[] {
    return this.data.users;
  }

  getUserById(id: string): User | undefined {
    return this.data.users.find(u => u.id === id);
  }

  getUserByEmail(email: string): User | undefined {
    return this.data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }

  getUserByUsername(username: string): User | undefined {
    return this.data.users.find(u => u.username.toLowerCase() === username.toLowerCase());
  }

  getUserPasswordHash(userId: string): string | undefined {
    return this.data.passwordHashes[userId];
  }

  createUser(email: string, username: string, displayName: string, rawPassword: string, role: UserRole = 'user'): User {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(rawPassword, salt);
    const id = 'u-' + Math.random().toString(36).substring(2, 9);
    
    const newUser: User = {
      id,
      email,
      username,
      displayName,
      bio: '',
      avatar: DEFAULT_AVATARS[Math.floor(Math.random() * DEFAULT_AVATARS.length)],
      role,
      socialLinks: {},
      followersCount: 0,
      followingCount: 0,
      bookmarks: [],
      following: [],
      createdAt: new Date().toISOString()
    };

    this.data.users.push(newUser);
    this.data.passwordHashes[id] = hash;
    this.save();
    return newUser;
  }

  updateUserProfile(userId: string, profileData: Partial<Pick<User, 'displayName' | 'bio' | 'avatar' | 'socialLinks' | 'banner'>>): User {
    const user = this.getUserById(userId);
    if (!user) throw new Error('User not found');
    
    if (profileData.displayName) user.displayName = profileData.displayName;
    if (profileData.bio !== undefined) user.bio = profileData.bio;
    if (profileData.avatar) user.avatar = profileData.avatar;
    if (profileData.banner !== undefined) user.banner = profileData.banner;
    if (profileData.socialLinks) user.socialLinks = { ...user.socialLinks, ...profileData.socialLinks };

    // Cascade update to articles written by this user
    this.data.articles.forEach(article => {
      if (article.authorId === userId) {
        if (profileData.displayName) article.authorName = profileData.displayName;
        if (profileData.avatar) article.authorAvatar = profileData.avatar;
      }
    });

    this.save();
    return user;
  }

  deleteUser(userId: string): boolean {
    const index = this.data.users.findIndex(u => u.id === userId);
    if (index === -1) return false;

    this.data.users.splice(index, 1);
    delete this.data.passwordHashes[userId];
    
    // Also change articles status or delete? We can delete or assign to unknown
    this.data.articles = this.data.articles.filter(a => a.authorId !== userId);
    this.data.comments = this.data.comments.filter(c => c.authorId !== userId);
    this.save();
    return true;
  }

  // Articles CRUD Methods
  getArticles(status?: ArticleStatus): Article[] {
    if (status) {
      return this.data.articles.filter(a => a.status === status);
    }
    return this.data.articles;
  }

  getArticleById(id: string): Article | undefined {
    return this.data.articles.find(a => a.id === id);
  }

  getArticleBySlug(slug: string): Article | undefined {
    return this.data.articles.find(a => a.slug === slug);
  }

  createArticle(authorId: string, payload: { title: string; subtitle?: string; content: string; categories: string[]; tags: string[]; status: ArticleStatus; featuredImage?: string; summary?: string }): Article {
    const author = this.getUserById(authorId);
    if (!author) throw new Error('Author not found');

    const id = 'a-' + Math.random().toString(36).substring(2, 9);
    let baseSlug = generateSlug(payload.title) || 'draft';
    
    // Ensure slug uniqueness
    let slug = baseSlug;
    let counter = 1;
    while (this.data.articles.some(a => a.slug === slug)) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    const calculatedSummary = payload.summary || payload.content.replace(/[#*`>_-]/g, '').substring(0, 160).trim() + '...';

    const newArticle: Article = {
      id,
      slug,
      title: payload.title,
      subtitle: payload.subtitle,
      content: payload.content,
      summary: calculatedSummary,
      featuredImage: payload.featuredImage || DEFAULT_IMAGES[Math.floor(Math.random() * DEFAULT_IMAGES.length)],
      authorId,
      authorName: author.displayName,
      authorAvatar: author.avatar,
      categories: payload.categories && payload.categories.length > 0 ? payload.categories : ['Uncategorized'],
      tags: payload.tags || [],
      status: payload.status,
      readTime: calculateReadingTime(payload.content),
      likes: [],
      viewsCount: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.data.articles.push(newArticle);
    this.save();
    return newArticle;
  }

  updateArticle(articleId: string, userId: string, userRole: UserRole, payload: Partial<Omit<Article, 'id' | 'slug' | 'authorId' | 'authorName' | 'authorAvatar' | 'createdAt' | 'updatedAt'>>): Article {
    const article = this.getArticleById(articleId);
    if (!article) throw new Error('Article not found');
    
    // Authorize: Only the author or an admin can update
    if (article.authorId !== userId && userRole !== 'admin') {
      throw new Error('Unauthorized update request');
    }

    if (payload.title && payload.title !== article.title) {
      article.title = payload.title;
      // Regenerate unique slug if title has changed and it was a draft
      if (article.status === 'draft') {
        let baseSlug = generateSlug(payload.title);
        let slug = baseSlug;
        let counter = 1;
        while (this.data.articles.some(a => a.slug === slug && a.id !== articleId)) {
          slug = `${baseSlug}-${counter}`;
          counter++;
        }
        article.slug = slug;
      }
    }

    if (payload.subtitle !== undefined) article.subtitle = payload.subtitle;
    if (payload.content !== undefined) {
      article.content = payload.content;
      article.readTime = calculateReadingTime(payload.content);
      if (!payload.summary) {
        article.summary = payload.content.replace(/[#*`>_-]/g, '').substring(0, 160).trim() + '...';
      }
    }
    if (payload.summary !== undefined) article.summary = payload.summary;
    if (payload.featuredImage !== undefined) article.featuredImage = payload.featuredImage;
    if (payload.categories !== undefined) article.categories = payload.categories.length > 0 ? payload.categories : ['Uncategorized'];
    if (payload.tags !== undefined) article.tags = payload.tags;
    
    if (payload.status !== undefined) {
      article.status = payload.status;
    }

    article.updatedAt = new Date().toISOString();
    this.save();
    return article;
  }

  deleteArticle(articleId: string, userId: string, userRole: UserRole): boolean {
    const index = this.data.articles.findIndex(a => a.id === articleId);
    if (index === -1) return false;

    const article = this.data.articles[index];
    if (article.authorId !== userId && userRole !== 'admin') {
      throw new Error('Unauthorized delete request');
    }

    this.data.articles.splice(index, 1);
    // Delete corresponding comments
    this.data.comments = this.data.comments.filter(c => c.articleId !== articleId);
    
    // Remove from users bookmarks
    this.data.users.forEach(u => {
      u.bookmarks = u.bookmarks.filter(bId => bId !== articleId);
    });

    this.save();
    return true;
  }

  incrementViews(slug: string): boolean {
    const article = this.getArticleBySlug(slug);
    if (!article) return false;
    article.viewsCount = (article.viewsCount || 0) + 1;
    this.save();
    return true;
  }

  // Comments Methods
  getCommentsForArticle(articleId: string): Comment[] {
    return this.data.comments
      .filter(c => c.articleId === articleId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  createComment(articleId: string, authorId: string, content: string): Comment {
    const author = this.getUserById(authorId);
    if (!author) throw new Error('Author not found');

    const article = this.getArticleById(articleId);
    if (!article) throw new Error('Article not found');

    const id = 'c-' + Math.random().toString(36).substring(2, 9);
    const newComment: Comment = {
      id,
      articleId,
      authorId,
      authorName: author.displayName,
      authorAvatar: author.avatar,
      content,
      createdAt: new Date().toISOString()
    };

    this.data.comments.push(newComment);
    
    // Update comments count on article
    article.commentsCount = this.getCommentsForArticle(articleId).length;

    this.save();
    return newComment;
  }

  deleteComment(commentId: string, userId: string, userRole: UserRole): boolean {
    const index = this.data.comments.findIndex(c => c.id === commentId);
    if (index === -1) return false;

    const comment = this.data.comments[index];
    const article = this.getArticleById(comment.articleId);

    if (comment.authorId !== userId && userRole !== 'admin') {
      throw new Error('Unauthorized comment deleting');
    }

    this.data.comments.splice(index, 1);

    if (article) {
      article.commentsCount = this.getCommentsForArticle(article.id).length;
    }

    this.save();
    return true;
  }

  // Interactivity Interactions: Like / Bookmark / Follow
  toggleLike(articleId: string, userId: string): { liked: boolean; likesCount: number } {
    const article = this.getArticleById(articleId);
    if (!article) throw new Error('Article not found');

    const userIndex = article.likes.indexOf(userId);
    let liked = false;
    if (userIndex === -1) {
      article.likes.push(userId);
      liked = true;
    } else {
      article.likes.splice(userIndex, 1);
      liked = false;
    }
    this.save();
    return { liked, likesCount: article.likes.length };
  }

  toggleBookmark(articleId: string, userId: string): boolean {
    const user = this.getUserById(userId);
    if (!user) throw new Error('User not found');

    const index = user.bookmarks.indexOf(articleId);
    let bookmarked = false;
    if (index === -1) {
      user.bookmarks.push(articleId);
      bookmarked = true;
    } else {
      user.bookmarks.splice(index, 1);
      bookmarked = false;
    }
    this.save();
    return bookmarked;
  }

  toggleFollow(targetAuthorId: string, followerUserId: string): { followed: boolean; followerCount: number } {
    if (targetAuthorId === followerUserId) throw new Error('You cannot follow yourself');

    const targetAuthor = this.getUserById(targetAuthorId);
    const followerUser = this.getUserById(followerUserId);

    if (!targetAuthor || !followerUser) throw new Error('User not found');

    const followingIndex = followerUser.following.indexOf(targetAuthorId);
    let followed = false;

    if (followingIndex === -1) {
      followerUser.following.push(targetAuthorId);
      targetAuthor.followersCount = (targetAuthor.followersCount || 0) + 1;
      followed = true;
    } else {
      followerUser.following.splice(followingIndex, 1);
      targetAuthor.followersCount = Math.max(0, (targetAuthor.followersCount || 0) - 1);
      followed = false;
    }

    followerUser.followingCount = followerUser.following.length;

    this.save();
    return { followed, followerCount: targetAuthor.followersCount };
  }

  // Subscribers / Newsletter
  addSubscription(email: string): NewsletterSubscriber {
    const trimmed = email.trim().toLowerCase();
    const existing = this.data.subscribers.find(s => s.email === trimmed);
    if (existing) return existing;

    const sub: NewsletterSubscriber = {
      id: 's-' + Math.random().toString(36).substring(2, 9),
      email: trimmed,
      subscribedAt: new Date().toISOString()
    };
    this.data.subscribers.push(sub);
    this.save();
    return sub;
  }

  getNewsletterSubscribers(): NewsletterSubscriber[] {
    return this.data.subscribers;
  }

  // Dashboard Stats API
  getStats(): DashboardStats {
    const published = this.data.articles.filter(a => a.status === 'published');
    const totalPublished = published.length;
    const totalDrafts = this.data.articles.length - totalPublished;
    const totalLikes = this.data.articles.reduce((acc, current) => acc + current.likes.length, 0);
    const totalViews = this.data.articles.reduce((acc, current) => acc + (current.viewsCount || 0), 0);
    const totalUsers = this.data.users.length;

    // Articles by Category breakdown
    const categoriesMap: Record<string, number> = {};
    this.data.articles.forEach(article => {
      article.categories.forEach(cat => {
        categoriesMap[cat] = (categoriesMap[cat] || 0) + 1;
      });
    });

    const categoriesCount = Object.keys(categoriesMap).map(category => ({
      category,
      count: categoriesMap[category]
    }));

    return {
      totalPublished,
      totalDrafts,
      totalLikes,
      totalViews,
      totalUsers,
      articlesByStatus: [
        { status: 'Published', count: totalPublished },
        { status: 'Drafts', count: totalDrafts }
      ],
      categoriesCount
    };
  }
}

export const db = new DBService();
