import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useAlertStore = create(
  persist(
    (set) => ({
      // Live stock prices - updates in place, no duplicates
      livePrices: {},
      // Personal triggered alerts
      alerts: [],

      // Update a single live price (or add if new)
      updateLivePrice: (priceData) =>
        set((state) => ({
          livePrices: {
            ...state.livePrices,
            [priceData.symbol]: {
              ...priceData,
              updatedAt: Date.now(),
            },
          },
        })),

      // Add a personal alert (for triggered price alerts) - deduplicates by alert_id
      addAlert: (alert) =>
        set((state) => {
          // Skip if alert with same alert_id already exists
          if (alert.alert_id && state.alerts.some((a) => a.alert_id === alert.alert_id)) {
            return state;
          }
          return { alerts: [alert, ...state.alerts].slice(0, 50) };
        }),

      clearAlerts: () => set({ alerts: [] }),
      clearLivePrices: () => set({ livePrices: {} }),
    }),
    {
      name: "stock-alerts",
    }
  )
);
