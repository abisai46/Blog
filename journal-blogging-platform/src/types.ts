export interface SocialLinks {
  twitter?: string;
  github?: string;
  linkedin?: string;
  website?: string;
}

export type UserRole = 'user' | 'admin';

export interface User {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
  role: UserRole;
  socialLinks: SocialLinks;
  followersCount: number;
  followingCount: number;
  bookmarks: string[]; // List of article IDs
  following: string[]; // List of user IDs being followed
  createdAt: string;
  banner?: string;
}

export type ArticleStatus = 'draft' | 'published';

export interface Article {
  id: string;
  slug: string;
  title: string;
  subtitle?: string;
  content: string;
  summary: string;
  featuredImage?: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  categories: string[];
  tags: string[];
  status: ArticleStatus;
  readTime: number; // in minutes
  likes: string[]; // Array of user IDs who liked it
  viewsCount: number;
  commentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  articleId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
}

export interface DashboardStats {
  totalPublished: number;
  totalDrafts: number;
  totalLikes: number;
  totalViews: number;
  totalUsers: number;
  articlesByStatus: { status: string; count: number }[];
  categoriesCount: { category: string; count: number }[];
}
