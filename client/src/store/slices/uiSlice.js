import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  loading: false,
  error: null,
  theme: 'light',
  language: 'en',
  notifications: {
    enabled: true,
    types: {
      order: true,
      promotion: true,
      system: true,
    },
  },
  location: {
    enabled: false,
    latitude: null,
    longitude: null,
    address: null,
  },
  search: {
    query: '',
    results: [],
    history: [],
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    setTheme: (state, action) => {
      state.theme = action.payload;
    },
    setLanguage: (state, action) => {
      state.language = action.payload;
    },
    setNotificationEnabled: (state, action) => {
      state.notifications.enabled = action.payload;
    },
    setNotificationType: (state, action) => {
      const { type, enabled } = action.payload;
      state.notifications.types[type] = enabled;
    },
    setLocationEnabled: (state, action) => {
      state.location.enabled = action.payload;
    },
    setLocation: (state, action) => {
      state.location = {
        ...state.location,
        ...action.payload,
      };
    },
    clearLocation: (state) => {
      state.location = {
        enabled: false,
        latitude: null,
        longitude: null,
        address: null,
      };
    },
    setSearchQuery: (state, action) => {
      state.search.query = action.payload;
    },
    setSearchResults: (state, action) => {
      state.search.results = action.payload;
    },
    addToSearchHistory: (state, action) => {
      const query = action.payload;
      if (!state.search.history.includes(query)) {
        state.search.history = [query, ...state.search.history].slice(0, 10);
      }
    },
    clearSearchHistory: (state) => {
      state.search.history = [];
    },
    clearSearch: (state) => {
      state.search.query = '';
      state.search.results = [];
    },
    resetUI: (state) => {
      state.loading = false;
      state.error = null;
      state.theme = 'light';
      state.language = 'en';
      state.notifications = {
        enabled: true,
        types: {
          order: true,
          promotion: true,
          system: true,
        },
      };
      state.location = {
        enabled: false,
        latitude: null,
        longitude: null,
        address: null,
      };
      state.search = {
        query: '',
        results: [],
        history: [],
      };
    },
  },
});

export const {
  setLoading,
  setError,
  clearError,
  setTheme,
  setLanguage,
  setNotificationEnabled,
  setNotificationType,
  setLocationEnabled,
  setLocation,
  clearLocation,
  setSearchQuery,
  setSearchResults,
  addToSearchHistory,
  clearSearchHistory,
  clearSearch,
  resetUI,
} = uiSlice.actions;

export default uiSlice.reducer;