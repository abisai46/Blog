import { User, Article, Comment, DashboardStats, NewsletterSubscriber } from '../types';

class ApiService {
  private tokenKey = 'medium_session_token';
  private userKey = 'medium_session_user';

  setSession(token: string, user: User) {
    localStorage.setItem(this.tokenKey, token);
    localStorage.setItem(this.userKey, JSON.stringify(user));
  }

  clearSession() {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.userKey);
  }

  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  getSavedUser(): User | null {
    const raw = localStorage.getItem(this.userKey);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers = new Headers(options.headers || {});

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    const response = await fetch(endpoint, config);

    if (!response.ok) {
      let message = 'An unexpected error occurred';
      try {
        const errorData = await response.json();
        message = errorData.error || message;
      } catch {
        // Fallback for non-JSON or parsing error
      }
      throw new Error(message);
    }

    return response.json() as Promise<T>;
  }

  // Auth Methods
  async signup(email: string, username: string, displayName: string, password: string): Promise<{ user: User; token: string }> {
    const res = await this.request<{ user: User; token: string }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, username, displayName, password }),
    });
    this.setSession(res.token, res.user);
    return res;
  }

  async login(emailOrUsername: string, password: string): Promise<{ user: User; token: string }> {
    const res = await this.request<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ emailOrUsername, password }),
    });
    this.setSession(res.token, res.user);
    return res;
  }

  async getCurrentUser(): Promise<{ user: User }> {
    try {
      const res = await this.request<{ user: User }>('/api/auth/me');
      localStorage.setItem(this.userKey, JSON.stringify(res.user));
      return res;
    } catch (err) {
      this.clearSession();
      throw err;
    }
  }

  // Public/Author Articles fetch methods
  async getArticles(filters: { search?: string; category?: string; tag?: string; authorId?: string } = {}): Promise<Article[]> {
    const params = new URLSearchParams();
    if (filters.search) params.append('search', filters.search);
    if (filters.category) params.append('category', filters.category);
    if (filters.tag) params.append('tag', filters.tag);
    if (filters.authorId) params.append('authorId', filters.authorId);

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<Article[]>(`/api/articles${query}`);
  }

  async getMyArticles(): Promise<Article[]> {
    return this.request<Article[]>('/api/my/articles');
  }

  async getArticleBySlug(slug: string): Promise<Article> {
    return this.request<Article>(`/api/articles/by-slug/${slug}`);
  }

  // Write/Edit operations
  async createArticle(articleData: Partial<Article>): Promise<Article> {
    return this.request<Article>('/api/articles', {
      method: 'POST',
      body: JSON.stringify(articleData),
    });
  }

  async updateArticle(id: string, articleData: Partial<Article>): Promise<Article> {
    return this.request<Article>(`/api/articles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(articleData),
    });
  }

  async deleteArticle(id: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/articles/${id}`, {
      method: 'DELETE',
    });
  }

  // Comments layer
  async getComments(articleId: string): Promise<Comment[]> {
    return this.request<Comment[]>(`/api/articles/${articleId}/comments`);
  }

  async postComment(articleId: string, content: string): Promise<Comment> {
    return this.request<Comment>(`/api/articles/${articleId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  async deleteComment(commentId: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/comments/${commentId}`, {
      method: 'DELETE',
    });
  }

  // Interactivity Actions
  async toggleLike(articleId: string): Promise<{ liked: boolean; likesCount: number }> {
    return this.request<{ liked: boolean; likesCount: number }>(`/api/articles/${articleId}/like`, {
      method: 'POST',
    });
  }

  async toggleBookmark(articleId: string): Promise<{ bookmarked: boolean }> {
    return this.request<{ bookmarked: boolean }>(`/api/articles/${articleId}/bookmark`, {
      method: 'POST',
    });
  }

  async toggleFollow(authorId: string): Promise<{ followed: boolean; followerCount: number }> {
    return this.request<{ followed: boolean; followerCount: number }>(`/api/authors/${authorId}/follow`, {
      method: 'POST',
    });
  }

  // User Profile
  async getAuthorProfile(idOrUsername: string): Promise<{ author: User; articles: Article[]; bookmarkedArticles: Article[] }> {
    return this.request<{ author: User; articles: Article[]; bookmarkedArticles: Article[] }>(`/api/authors/${idOrUsername}`);
  }

  async updateProfile(profileData: Partial<User>): Promise<User> {
    const updated = await this.request<User>('/api/authors/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
    localStorage.setItem(this.userKey, JSON.stringify(updated));
    return updated;
  }

  // Newsletter Subscriptions
  async subscribeNewsletter(email: string): Promise<{ message: string }> {
    return this.request<{ message: string }>('/api/newsletter/subscribe', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // AI tag suggestions
  async suggestTags(title: string, content: string): Promise<{ tags: string[] }> {
    return this.request<{ tags: string[] }>('/api/gemini/suggest-tags', {
      method: 'POST',
      body: JSON.stringify({ title, content }),
    });
  }

  // AI profile banner generation
  async suggestBanner(prompt: string): Promise<{ bannerUrl: string; styleTitle: string; colorHex: string }> {
    return this.request<{ bannerUrl: string; styleTitle: string; colorHex: string }>('/api/gemini/generate-banner', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    });
  }

  // Admin Level Panel
  async getAdminStats(): Promise<DashboardStats> {
    return this.request<DashboardStats>('/api/admin/stats');
  }

  async getAdminUsers(): Promise<Omit<User, 'passwordHash' | 'bookmarks' | 'following'>[]> {
    return this.request<Omit<User, 'passwordHash' | 'bookmarks' | 'following'>[]>('/api/admin/users');
  }

  async deleteUser(userId: string): Promise<{ message: string }> {
    return this.request<{ message: string }>(`/api/admin/users/${userId}`, {
      method: 'DELETE',
    });
  }

  async getAdminSubscribers(): Promise<NewsletterSubscriber[]> {
    return this.request<NewsletterSubscriber[]>('/api/admin/subscribers');
  }

  async moderateArticle(id: string, moderationData: { status: string; title: string; categories: string[] }): Promise<{ message: string; article: Article }> {
    return this.request<{ message: string; article: Article }>(`/api/admin/articles/${id}/moderate`, {
      method: 'PUT',
      body: JSON.stringify(moderationData),
    });
  }
}

export const api = new ApiService();
export default api;
