import { configureStore } from '@reduxjs/toolkit';
import auth from './authSlice';
export const store = configureStore({ reducer: { auth } }); // access token lives in memory; refresh token is an httpOnly cookie
