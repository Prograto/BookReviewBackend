import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import bcrypt from "bcrypt";
import { body, validationResult } from "express-validator";
import { authenticateToken, generateToken, type AuthRequest } from "./middleware/auth";
import { insertUserSchema, loginSchema, insertBookSchema, insertReviewSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  app.post('/api/auth/signup',
    body('name').notEmpty(),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      try {
        const { name, email, password } = insertUserSchema.parse(req.body);

        const existingUser = await storage.getUserByEmail(email);
        if (existingUser) {
          return res.status(400).json({ error: 'Email already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await storage.createUser({
          name,
          email,
          password: hashedPassword,
        });

        const token = generateToken({ id: user._id, email: user.email, name: user.name });

        res.json({
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
          },
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message || 'Signup failed' });
      }
    }
  );

  app.post('/api/auth/login',
    body('email').isEmail(),
    body('password').notEmpty(),
    async (req, res) => {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ error: errors.array()[0].msg });
      }

      try {
        const { email, password } = loginSchema.parse(req.body);

        const user = await storage.getUserByEmail(email);
        if (!user) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }

        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
          return res.status(401).json({ error: 'Invalid email or password' });
        }

        const token = generateToken({ id: user._id, email: user.email, name: user.name });

        res.json({
          token,
          user: {
            id: user._id,
            name: user.name,
            email: user.email,
          },
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message || 'Login failed' });
      }
    }
  );

  app.get('/api/auth/me', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const user = await storage.getUserById(req.user!.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({
        id: user._id,
        name: user.name,
        email: user.email,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch user' });
    }
  });

  // fetch public user info by id
  app.get('/api/users/:id', async (req, res) => {
    try {
      const user = await storage.getUserById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json({ id: user._id, name: user.name });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch user' });
    }
  });

  // simple health endpoint for deployments
  app.get('/api/health', async (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/books', async (req, res) => {
    try {
      const { search, genre, author, year, page = '1', limit = '5' } = req.query;

      const filters = {
        search: search as string,
        genre: genre as string,
        author: author as string,
        year: year as string,
      };

      const result = await storage.getBooks(
        filters,
        parseInt(page as string),
        parseInt(limit as string)
      );

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch books' });
    }
  });

  app.get('/api/books/:id', async (req, res) => {
    try {
      const book = await storage.getBookById(req.params.id);
      if (!book) {
        return res.status(404).json({ error: 'Book not found' });
      }

      res.json(book);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch book' });
    }
  });

  app.post('/api/books', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const bookData = insertBookSchema.parse(req.body);
      const book = await storage.createBook({
        ...bookData,
        addedBy: req.user!.id,
      });

      res.status(201).json(book);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to create book' });
    }
  });

  app.put('/api/books/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const book = await storage.getBookById(req.params.id);
      if (!book) {
        return res.status(404).json({ error: 'Book not found' });
      }

      if (book.addedBy !== req.user!.id) {
        return res.status(403).json({ error: 'Not authorized to update this book' });
      }

      const bookData = insertBookSchema.parse(req.body);
      const updatedBook = await storage.updateBook(req.params.id, bookData);

      res.json(updatedBook);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to update book' });
    }
  });

  app.delete('/api/books/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const book = await storage.getBookById(req.params.id);
      if (!book) {
        return res.status(404).json({ error: 'Book not found' });
      }

      if (book.addedBy !== req.user!.id) {
        return res.status(403).json({ error: 'Not authorized to delete this book' });
      }

      await storage.deleteBook(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete book' });
    }
  });

  app.get('/api/books/:id/reviews', async (req, res) => {
    try {
      const reviews = await storage.getReviewsByBookId(req.params.id);
      res.json(reviews);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch reviews' });
    }
  });

  app.post('/api/books/:id/reviews', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const reviewData = insertReviewSchema.parse({
        ...req.body,
        bookId: req.params.id,
      });

      const review = await storage.createReview({
        ...reviewData,
        userId: req.user!.id,
        userName: req.user!.name,
      });

      res.status(201).json(review);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to create review' });
    }
  });

  app.put('/api/reviews/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const reviews = await storage.getReviewsByUserId(req.user!.id);
      const review = reviews.find(r => r._id === req.params.id);

      if (!review) {
        return res.status(404).json({ error: 'Review not found' });
      }

      if (review.userId !== req.user!.id) {
        return res.status(403).json({ error: 'Not authorized to update this review' });
      }

      const { rating, reviewText } = req.body;
      const updatedReview = await storage.updateReview(req.params.id, reviewText, rating);

      res.json(updatedReview);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to update review' });
    }
  });

  app.delete('/api/reviews/:id', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const reviews = await storage.getReviewsByUserId(req.user!.id);
      const review = reviews.find(r => r._id === req.params.id);

      if (!review) {
        return res.status(404).json({ error: 'Review not found' });
      }

      if (review.userId !== req.user!.id) {
        return res.status(403).json({ error: 'Not authorized to delete this review' });
      }

      await storage.deleteReview(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete review' });
    }
  });

  app.get('/api/profile/:userId/books', async (req, res) => {
    try {
      const books = await storage.getBooksByUserId(req.params.userId);
      res.json(books);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch user books' });
    }
  });

  app.get('/api/profile/:userId/reviews', async (req, res) => {
    try {
      const reviews = await storage.getReviewsByUserId(req.params.userId);
      res.json(reviews);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to fetch user reviews' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
