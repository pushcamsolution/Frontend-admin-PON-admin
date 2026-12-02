import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface LoginResponse {
  token: string;
  user?: any;
  [key: string]: any; // Allow for additional response fields
}

export interface AuthState {
  token: string | null;
  isAuthenticated: boolean;
  loginResponse: LoginResponse | null;
  liveEventId: string | null;
}

const initialState: AuthState = {
  token: null,
  isAuthenticated: false,
  loginResponse: null,
  liveEventId: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
      state.isAuthenticated = true;
    },
    setLoginResponse: (state, action: PayloadAction<LoginResponse>) => {
      state.loginResponse = action.payload;
      state.token = action.payload.token;
      state.isAuthenticated = true;
    },

    setLiveEventId: (state, action: PayloadAction<string | null>) => {
      state.liveEventId = action.payload;
    },

    clearToken: (state) => {
      state.token = null;
      state.isAuthenticated = false;
      state.loginResponse = null;
      state.liveEventId = null;
    },
  },
});

export const { setToken, setLoginResponse, setLiveEventId, clearToken } = authSlice.actions;
export default authSlice.reducer;
