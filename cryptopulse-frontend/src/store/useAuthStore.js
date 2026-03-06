import { create } from "zustand";

export const useAuthStore = create((set) => ({
  accessToken: localStorage.getItem("access") || null,

  setToken: (token) => {
    localStorage.setItem("access", token);
    set({ accessToken: token });
  },

  logout: () => {
    localStorage.removeItem("access");
    set({ accessToken: null });
  },
}));