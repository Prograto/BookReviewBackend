import { UserModel, BookModel, ReviewModel } from './models';
import type { User, Book, Review, InsertUser, InsertBook, InsertReview } from '@shared/schema';

export interface IStorage {
  createUser(user: InsertUser): Promise<User>;
  getUserByEmail(email: string): Promise<User | null>;
  getUserById(id: string): Promise<User | null>;
  
  createBook(book: InsertBook & { addedBy: string }): Promise<Book>;
  getBooks(filters?: { search?: string; genre?: string; author?: string }, page?: number, limit?: number): Promise<{ books: Book[]; total: number }>;
  getBookById(id: string): Promise<Book | null>;
  updateBook(id: string, book: Partial<InsertBook>): Promise<Book | null>;
  deleteBook(id: string): Promise<boolean>;
  getBooksByUserId(userId: string): Promise<Book[]>;
  
  createReview(review: InsertReview & { userId: string; userName: string }): Promise<Review>;
  getReviewsByBookId(bookId: string): Promise<Review[]>;
  getReviewsByUserId(userId: string): Promise<Review[]>;
  updateReview(id: string, reviewText: string, rating: number): Promise<Review | null>;
  deleteReview(id: string): Promise<boolean>;
}

export class MongoStorage implements IStorage {
  async createUser(user: InsertUser): Promise<User> {
    const newUser = await UserModel.create(user);
    return {
      _id: String(newUser._id),
      name: newUser.name,
      email: newUser.email,
      password: newUser.password,
    };
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const user = await UserModel.findOne({ email });
    if (!user) return null;
    return {
      _id: String(user._id),
      name: user.name,
      email: user.email,
      password: user.password,
    };
  }

  async getUserById(id: string): Promise<User | null> {
    const user = await UserModel.findById(id);
    if (!user) return null;
    return {
      _id: String(user._id),
      name: user.name,
      email: user.email,
      password: user.password,
    };
  }

  async createBook(book: InsertBook & { addedBy: string }): Promise<Book> {
    const newBook = await BookModel.create(book);
    return {
      _id: String(newBook._id),
      title: newBook.title,
      author: newBook.author,
      description: newBook.description,
      genre: newBook.genre,
      year: newBook.year,
      imageUrl: (newBook as any).imageUrl || null,
      addedBy: newBook.addedBy,
      createdAt: newBook.createdAt,
    };
  }

  async getBooks(filters?: { search?: string; genre?: string; author?: string }, page = 1, limit = 5): Promise<{ books: Book[]; total: number }> {
    const query: any = {};
    
    if (filters?.search) {
      query.$or = [
        { title: { $regex: filters.search, $options: 'i' } },
        { author: { $regex: filters.search, $options: 'i' } },
      ];
    }
    
    if (filters?.genre) {
      query.genre = { $regex: filters.genre, $options: 'i' };
    }
    
    if (filters?.author) {
      query.author = { $regex: filters.author, $options: 'i' };
    }
    
    if ((filters as any)?.year) {
      const yearNum = parseInt((filters as any).year, 10);
      if (!isNaN(yearNum)) {
        query.year = yearNum;
      }
    }

    const total = await BookModel.countDocuments(query);
    const books = await BookModel
      .find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return {
      books: books.map(book => ({
        _id: String(book._id),
        title: book.title,
        author: book.author,
        description: book.description,
        genre: book.genre,
        year: book.year,
        imageUrl: (book as any).imageUrl || null,
        addedBy: book.addedBy,
        createdAt: book.createdAt,
      })),
      total,
    };
  }

  async getBookById(id: string): Promise<Book | null> {
    const book = await BookModel.findById(id);
    if (!book) return null;
    return {
      _id: String(book._id),
      title: book.title,
      author: book.author,
      description: book.description,
      genre: book.genre,
      year: book.year,
      imageUrl: (book as any).imageUrl || null,
      addedBy: book.addedBy,
      createdAt: book.createdAt,
    };
  }

  async updateBook(id: string, bookData: Partial<InsertBook>): Promise<Book | null> {
    const book = await BookModel.findByIdAndUpdate(id, bookData, { new: true });
    if (!book) return null;
    return {
      _id: String(book._id),
      title: book.title,
      author: book.author,
      description: book.description,
      genre: book.genre,
      year: book.year,
      imageUrl: (book as any).imageUrl || null,
      addedBy: book.addedBy,
      createdAt: book.createdAt,
    };
  }

  async deleteBook(id: string): Promise<boolean> {
    const result = await BookModel.findByIdAndDelete(id);
    await ReviewModel.deleteMany({ bookId: id });
    return !!result;
  }

  async getBooksByUserId(userId: string): Promise<Book[]> {
    const books = await BookModel.find({ addedBy: userId }).sort({ createdAt: -1 });
    return books.map(book => ({
      _id: String(book._id),
      title: book.title,
      author: book.author,
      description: book.description,
      genre: book.genre,
      year: book.year,
      imageUrl: (book as any).imageUrl || null,
      addedBy: book.addedBy,
      createdAt: book.createdAt,
    }));
  }

  async createReview(review: InsertReview & { userId: string; userName: string }): Promise<Review> {
    const newReview = await ReviewModel.create(review);
    return {
      _id: String(newReview._id),
      bookId: newReview.bookId,
      userId: newReview.userId,
      userName: newReview.userName,
      rating: newReview.rating,
      reviewText: newReview.reviewText,
      createdAt: newReview.createdAt,
    };
  }

  async getReviewsByBookId(bookId: string): Promise<Review[]> {
    const reviews = await ReviewModel.find({ bookId }).sort({ createdAt: -1 });
    return reviews.map(review => ({
      _id: String(review._id),
      bookId: review.bookId,
      userId: review.userId,
      userName: review.userName,
      rating: review.rating,
      reviewText: review.reviewText,
      createdAt: review.createdAt,
    }));
  }

  async getReviewsByUserId(userId: string): Promise<Review[]> {
    const reviews = await ReviewModel.find({ userId }).sort({ createdAt: -1 });
    return reviews.map(review => ({
      _id: String(review._id),
      bookId: review.bookId,
      userId: review.userId,
      userName: review.userName,
      rating: review.rating,
      reviewText: review.reviewText,
      createdAt: review.createdAt,
    }));
  }

  async updateReview(id: string, reviewText: string, rating: number): Promise<Review | null> {
    const review = await ReviewModel.findByIdAndUpdate(
      id,
      { reviewText, rating },
      { new: true }
    );
    if (!review) return null;
    return {
      _id: String(review._id),
      bookId: review.bookId,
      userId: review.userId,
      userName: review.userName,
      rating: review.rating,
      reviewText: review.reviewText,
      createdAt: review.createdAt,
    };
  }

  async deleteReview(id: string): Promise<boolean> {
    const result = await ReviewModel.findByIdAndDelete(id);
    return !!result;
  }
}

export const storage = new MongoStorage();
