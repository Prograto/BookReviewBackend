import mongoose, { Schema, Document } from 'mongoose';
import type { User, Book, Review } from '@shared/schema';

interface UserDocument extends Omit<User, '_id'>, Document {}
interface BookDocument extends Omit<Book, '_id'>, Document {}
interface ReviewDocument extends Omit<Review, '_id'>, Document {}

const userSchema = new Schema<UserDocument>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const bookSchema = new Schema<BookDocument>({
  title: { type: String, required: true },
  author: { type: String, required: true },
  description: { type: String, required: true },
  genre: { type: String, required: true },
  year: { type: Number, required: true },
  imageUrl: { type: String, required: false },
  addedBy: { type: String, required: true, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

const reviewSchema = new Schema<ReviewDocument>({
  bookId: { type: String, required: true, ref: 'Book' },
  userId: { type: String, required: true, ref: 'User' },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  reviewText: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export const UserModel = mongoose.model<UserDocument>('User', userSchema);
export const BookModel = mongoose.model<BookDocument>('Book', bookSchema);
export const ReviewModel = mongoose.model<ReviewDocument>('Review', reviewSchema);
