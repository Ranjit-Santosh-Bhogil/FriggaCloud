import mongoose from 'mongoose';

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || !mongoUri.trim()) {
    console.error(
      'Database connection failed: MONGO_URI is not set in environment variables.'
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB.');
  } catch (error) {
    console.error(
      'Database connection failed. Check that MongoDB is running and MONGO_URI in server/.env is valid.'
    );
    if (error?.name) {
      console.error(`Error type: ${error.name}`);
    }
    process.exit(1);
  }
};

export default connectDB;
