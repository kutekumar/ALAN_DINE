import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = 'http://192.168.1.100:5000/api'; // Change this to your server's IP

const initialState = {
  menuItems: [],
  menuByCategory: {},
  categories: [],
  loading: false,
  error: null,
  filters: {
    category: '',
    search: '',
    dietary: [],
  },
  currentRestaurant: null,
  pagination: {
    current: 1,
    total: 0,
    count: 0,
  },
};

// Get menu items for a restaurant
export const fetchMenuByRestaurant = createAsyncThunk(
  'menu/fetchMenuByRestaurant',
  async ({ restaurantId, page = 1, limit = 50, filters = {} }, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams({
        page,
        limit,
      });

      // Add filters to params
      Object.entries(filters).forEach(([key, value]) => {
        if (value) {
          if (Array.isArray(value)) {
            value.forEach(item => params.append(key, item));
          } else {
            params.append(key, value);
          }
        }
      });

      const response = await axios.get(`${API_URL}/menu/restaurant/${restaurantId}?${params}`);
      return response.data.data;
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message);
      }
      return rejectWithValue(error.message);
    }
  }
);

// Get all menu categories
export const fetchMenuCategories = createAsyncThunk(
  'menu/fetchMenuCategories',
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/menu/categories`);
      return response.data.data;
    } catch (error) {
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message);
      }
      return rejectWithValue(error.message);
    }
  }
);

const menuSlice = createSlice({
  name: 'menu',
  initialState,
  reducers: {
    setMenuFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearMenuFilters: (state) => {
      state.filters = {
        category: '',
        search: '',
        dietary: [],
      };
    },
    setCurrentRestaurant: (state, action) => {
      state.currentRestaurant = action.payload;
    },
    clearCurrentRestaurant: (state) => {
      state.currentRestaurant = null;
    },
    resetMenu: (state) => {
      state.menuItems = [];
      state.menuByCategory = {};
      state.categories = [];
      state.loading = false;
      state.error = null;
      state.filters = {
        category: '',
        search: '',
        dietary: [],
      };
      state.currentRestaurant = null;
      state.pagination = {
        current: 1,
        total: 0,
        count: 0,
      };
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch menu by restaurant
      .addCase(fetchMenuByRestaurant.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMenuByRestaurant.fulfilled, (state, action) => {
        state.loading = false;
        state.menuItems = action.payload.menuItems || [];
        state.menuByCategory = action.payload.menuByCategory || {};
        state.pagination = action.payload.pagination || {
          current: 1,
          total: 0,
          count: 0,
        };
        state.currentRestaurant = action.payload.restaurant;
      })
      .addCase(fetchMenuByRestaurant.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch menu categories
      .addCase(fetchMenuCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMenuCategories.fulfilled, (state, action) => {
        state.loading = false;
        state.categories = action.payload.categories || [];
      })
      .addCase(fetchMenuCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { 
  setMenuFilters, 
  clearMenuFilters, 
  setCurrentRestaurant, 
  clearCurrentRestaurant,
  resetMenu 
} = menuSlice.actions;

export default menuSlice.reducer;