import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Helper function to get API URL based on platform
const getApiUrl = () => {
  if (__DEV__) {
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:5001/api'; // Android emulator
    } else {
      // For iOS, use the actual IP address of your computer
      return 'http://192.168.1.8:5001/api'; // Your computer's IP address
    }
  } else {
    return 'http://127.0.0.1:5001/api'; // Production
  }
};

// Create axios instance with timeout
const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  timeout: 10000, // 10 seconds timeout
});

// Add request interceptor for debugging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for debugging
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`, response.data);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error);
    
    // Enhanced error handling for better debugging
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout - server taking too long to respond');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('Connection refused - server may not be running on port 5001');
    } else if (error.code === 'ENOTFOUND') {
      console.error('Server not found - check if server is running and IP address is correct');
    } else if (error.message === 'Network Error') {
      console.error('Network error - check your internet connection');
    }
    
    return Promise.reject(error);
  }
);

// Get token from AsyncStorage
const getToken = async () => {
  try {
    return await AsyncStorage.getItem('token');
  } catch (error) {
    return null;
  }
};

const getUser = async () => {
  try {
    const userData = await AsyncStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    return null;
  }
};

// Initialize state with default values
const initialState = {
  user: null,
  token: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,
};

// Register user
export const register = createAsyncThunk(
  'auth/register',
  async ({ firstName, lastName, email, phone, password, role }, { rejectWithValue }) => {
    try {
      console.log('Register API call with:', { firstName, lastName, email, phone, password, role });
      const response = await api.post('/auth/register', {
        firstName,
        lastName,
        email,
        phone,
        password,
        role,
      });
      console.log('Register API response:', response.data);

      if (response.data.success) {
        await AsyncStorage.setItem('token', response.data.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.data.user));
        return response.data.data;
      }
    } catch (error) {
      if (error.code === 'ECONNABORTED') {
        return rejectWithValue('Request timeout. Please check your internet connection and try again.');
      }
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message);
      }
      if (error.request) {
        return rejectWithValue('No response from server. Please check your connection.');
      }
      return rejectWithValue('An error occurred during registration. Please try again.');
    }
  }
);

// Login user
export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      console.log('Login API call with:', { email, password: '***' });
      const response = await api.post('/auth/login', {
        email,
        password,
      });
      console.log('Login API response:', response.data);

      if (response.data.success) {
        console.log('Login successful, storing token and user data...');
        await AsyncStorage.setItem('token', response.data.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.data.user));
        console.log('Token and user data stored successfully');
        return response.data.data;
      } else {
        console.log('Login failed - response not successful:', response.data);
        return rejectWithValue(response.data.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login API error:', error);
      if (error.code === 'ECONNABORTED') {
        return rejectWithValue('Request timeout. Please check your internet connection and try again.');
      }
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message);
      }
      if (error.request) {
        return rejectWithValue('No response from server. Please check your connection.');
      }
      return rejectWithValue('An error occurred during login. Please try again.');
    }
  }
);

// Logout user
export const logout = createAsyncThunk(
'auth/logout',
async (_, { rejectWithValue }) => {
  try {
    await AsyncStorage.removeItem('token');
    await AsyncStorage.removeItem('user');
    return null;
  } catch (error) {
    return rejectWithValue(error.message);
  }
}
);

// Get user profile
export const getProfile = createAsyncThunk(
  'auth/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const token = await getToken();
      const response = await api.get('/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        await AsyncStorage.setItem('user', JSON.stringify(response.data.data.user));
        return response.data.data.user;
      }
    } catch (error) {
      if (error.code === 'ECONNABORTED') {
        return rejectWithValue('Request timeout. Please check your internet connection and try again.');
      }
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message);
      }
      if (error.request) {
        return rejectWithValue('No response from server. Please check your connection.');
      }
      return rejectWithValue('Failed to load user profile. Please try again.');
    }
  }
);

// Change admin password
export const changeAdminPassword = createAsyncThunk(
  'auth/changeAdminPassword',
  async ({ currentPassword, newPassword }, { rejectWithValue }) => {
    try {
      const token = await getToken();
      const response = await api.put('/admin/change-password', {
        currentPassword,
        newPassword,
        confirmPassword: newPassword
      }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data.success) {
        return response.data.message;
      }
    } catch (error) {
      if (error.code === 'ECONNABORTED') {
        return rejectWithValue('Request timeout. Please check your internet connection and try again.');
      }
      if (error.response && error.response.data) {
        return rejectWithValue(error.response.data.message);
      }
      if (error.request) {
        return rejectWithValue('No response from server. Please check your connection.');
      }
      return rejectWithValue('Failed to change password. Please try again.');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setUser: (state, action) => {
      state.user = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Register
      .addCase(register.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
      })
      .addCase(register.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Login
      .addCase(login.pending, (state) => {
        console.log('Login pending - setting loading to true');
        state.isLoading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        console.log('Login fulfilled - updating state with:', action.payload);
        state.isLoading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        console.log('Login rejected - error:', action.payload);
        state.isLoading = false;
        state.error = action.payload;
      })
      // Logout
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
      })
      // Get profile
      .addCase(getProfile.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload;
      })
      .addCase(getProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      })
      // Change admin password
      .addCase(changeAdminPassword.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(changeAdminPassword.fulfilled, (state) => {
        state.isLoading = false;
      })
      .addCase(changeAdminPassword.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, setUser } = authSlice.actions;
export default authSlice.reducer;