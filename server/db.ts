import mongoose from 'mongoose';

export async function connectDB() {
  const MONGODB_URI = process.env.MONGODB_URI;

  if (!MONGODB_URI) {
    console.error('\u274c MONGODB_URI environment variable is not set');
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGODB_URI);
    console.log('\u2705 MongoDB connected successfully');
  } catch (error) {
    console.error('\u274c MongoDB connection error:', error);
    process.exit(1);
  }
}

mongoose.connection.on('disconnected', () => {
  console.log('MongoDB disconnected');
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  process.exit(0);
});
