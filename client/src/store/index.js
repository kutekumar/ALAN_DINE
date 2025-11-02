import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import restaurantsReducer from './slices/restaurantsSlice';
import menuReducer from './slices/menuSlice';
import ordersReducer from './slices/ordersSlice';
import cartReducer from './slices/cartSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    restaurants: restaurantsReducer,
    menu: menuReducer,
    orders: ordersReducer,
    cart: cartReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
        ignoredPaths: ['cart._h', 'cart._i', 'cart._j', 'cart._k'],
        ignoredActionPaths: ['payload.timestamp'],
        ignoredImmutableValues: true,
      },
    }),
});

// Add logging for debugging
store.subscribe(() => {
  const state = store.getState();
  console.log('Redux Store Update:', {
    auth: {
      isAuthenticated: state.auth.isAuthenticated,
      user: state.auth.user,
      token: state.auth.token ? '***' : null,
      isLoading: state.auth.isLoading,
      error: state.auth.error,
    },
  });
});

export default store;