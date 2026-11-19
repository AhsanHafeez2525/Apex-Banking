import axios from 'axios';

export const adminApiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/v1',
  headers: { 'Content-Type': 'application/json' },
});
