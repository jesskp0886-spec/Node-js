import { createSlice } from '@reduxjs/toolkit';
const slice = createSlice({
  name: 'auth', initialState: { token: null, user: null, ready: false },
  reducers: {
    setAuth: (s, { payload }) => { s.token = payload.accessToken; s.user = payload.user; s.ready = true; },
    clear: (s) => { s.token = null; s.user = null; s.ready = true; },
  },
});
export const { setAuth, clear } = slice.actions;
export default slice.reducer;
