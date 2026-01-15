import dotenv from 'dotenv';
dotenv.config();

export const DB = {
  connectionString: process.env.DATABASE_URL || ''
};

export const STORAGE = {
  provider: process.env.STORAGE_PROVIDER || 'local'
};
