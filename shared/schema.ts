import { z } from "zod";

export const insertUserSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const insertBookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  author: z.string().min(1, "Author is required"),
  description: z.string().min(1, "Description is required"),
  genre: z.string().min(1, "Genre is required"),
  year: z.number().min(1000).max(new Date().getFullYear()),
  imageUrl: z.string().url().optional(),
});

export const insertReviewSchema = z.object({
  bookId: z.string().min(1, "Book ID is required"),
  rating: z.number().min(1).max(5),
  reviewText: z.string().min(1, "Review text is required"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginUser = z.infer<typeof loginSchema>;
export type InsertBook = z.infer<typeof insertBookSchema>;
export type InsertReview = z.infer<typeof insertReviewSchema>;

export interface User {
  _id: string;
  name: string;
  email: string;
  password: string;
}

export interface Book {
  _id: string;
  title: string;
  author: string;
  description: string;
  genre: string;
  year: number;
  imageUrl?: string | null;
  addedBy: string;
  createdAt: Date;
}

export interface Review {
  _id: string;
  bookId: string;
  userId: string;
  userName: string;
  rating: number;
  reviewText: string;
  createdAt: Date;
}
