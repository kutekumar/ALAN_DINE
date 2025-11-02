import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';

const initialState = {
  items: [],
  total: 0,
  itemCount: 0,
  loading: false,
  error: null,
};

// Load cart from AsyncStorage
const loadCartFromStorage = async () => {
  try {
    const cartData = await AsyncStorage.getItem('cart');
    return cartData ? JSON.parse(cartData) : initialState;
  } catch (error) {
    console.error('Error loading cart from AsyncStorage:', error);
    return initialState;
  }
};

// Save cart to AsyncStorage
const saveCartToStorage = async (cart) => {
  try {
    await AsyncStorage.setItem('cart', JSON.stringify(cart));
  } catch (error) {
    console.error('Error saving cart to AsyncStorage:', error);
  }
};

// Calculate cart totals
const calculateCartTotals = (items) => {
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  return {
    items,
    total,
    itemCount,
  };
};

// Add item to cart
export const addToCart = createAsyncThunk(
  'cart/addItem',
  async (item, { getState }) => {
    const state = getState().cart;
    const existingItem = state.items.find(i => i.id === item.id);
    
    let newItems;
    if (existingItem) {
      newItems = state.items.map(i =>
        i.id === item.id
          ? { ...i, quantity: i.quantity + item.quantity }
          : i
      );
    } else {
      newItems = [...state.items, { ...item }];
    }
    
    const updatedCart = calculateCartTotals(newItems);
    saveCartToStorage(updatedCart);
    return updatedCart;
  }
);

// Remove item from cart
export const removeFromCart = createAsyncThunk(
  'cart/removeItem',
  async (itemId, { getState }) => {
    const state = getState().cart;
    const newItems = state.items.filter(item => item.id !== itemId);
    const updatedCart = calculateCartTotals(newItems);
    saveCartToStorage(updatedCart);
    return updatedCart;
  }
);

// Update item quantity
export const updateItemQuantity = createAsyncThunk(
  'cart/updateQuantity',
  async ({ itemId, quantity }, { getState }) => {
    const state = getState().cart;
    
    if (quantity <= 0) {
      const newItems = state.items.filter(item => item.id !== itemId);
      const updatedCart = calculateCartTotals(newItems);
      saveCartToStorage(updatedCart);
      return updatedCart;
    }
    
    const newItems = state.items.map(item =>
      item.id === itemId ? { ...item, quantity } : item
    );
    
    const updatedCart = calculateCartTotals(newItems);
    saveCartToStorage(updatedCart);
    return updatedCart;
  }
);

// Clear cart
export const clearCart = createAsyncThunk(
  'cart/clear',
  async () => {
    await AsyncStorage.removeItem('cart');
    return initialState;
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState: loadCartFromStorage(),
  reducers: {
    clearCartSync: (state) => {
      Object.assign(state, initialState);
      saveCartToStorage(initialState);
    },
    setCartItems: (state, action) => {
      const updatedCart = calculateCartTotals(action.payload);
      Object.assign(state, updatedCart);
      saveCartToStorage(updatedCart);
    },
  },
  extraReducers: (builder) => {
    builder
      // Add item
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Remove item
      .addCase(removeFromCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update quantity
      .addCase(updateItemQuantity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateItemQuantity.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(updateItemQuantity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Clear cart
      .addCase(clearCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(clearCart.fulfilled, (state, action) => {
        state.loading = false;
        Object.assign(state, action.payload);
      })
      .addCase(clearCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCartSync, setCartItems } = cartSlice.actions;

export default cartSlice.reducer;