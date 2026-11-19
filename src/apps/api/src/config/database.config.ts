export const databaseConfig = () => ({
  database: {
    url: process.env.DATABASE_URL,
    pool: { min: 2, max: 10 },
  },
});
