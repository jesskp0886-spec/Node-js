import axios from 'axios';
import { store } from '../store/store';
import { setAuth, clear } from '../store/authSlice';

export const api = axios.create({ baseURL: '/api', withCredentials: true });
api.interceptors.request.use((c) => {
  const t = store.getState().auth.token;
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});
let refreshing;
api.interceptors.response.use((r) => r, async (err) => {
  const orig = err.config;
  if (err.response?.status === 401 && !orig._retry && !orig.url.includes('/auth/')) {
    orig._retry = true;
    refreshing ||= api.post('/auth/refresh-token').finally(() => (refreshing = null));
    try { const { data } = await refreshing; store.dispatch(setAuth(data)); return api(orig); }
    catch { store.dispatch(clear()); }
  }
  throw err;
});
export const errMsg = (e) => e.response?.data?.message || 'Something went wrong. Please try again.';
