import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  FlatList,
  TextInput,
  Alert,
  Dimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchMenuByRestaurant, fetchMenuCategories } from '../store/slices/menuSlice';
import { addToCart } from '../store/slices/cartSlice';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const MenuScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const route = useRoute();
  const { restaurantId } = route.params;
  
  const { menuByCategory, categories, loading, error } = useSelector((state) => state.menu);
  const { user } = useSelector((state) => state.auth);
  
  const [selectedCategory, setSelectedCategory] = useState('Appetizers');
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredMenuItems, setFilteredMenuItems] = useState({});
  
  useEffect(() => {
    loadMenu();
    loadCategories();
  }, [restaurantId]);
  
  useEffect(() => {
    // Filter menu items based on search query
    if (searchQuery.trim() === '') {
      setFilteredMenuItems(menuByCategory);
    } else {
      const filtered = {};
      Object.keys(menuByCategory).forEach(category => {
        const filteredItems = menuByCategory[category].filter(item =>
          item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.description.toLowerCase().includes(searchQuery.toLowerCase())
        );
        if (filteredItems.length > 0) {
          filtered[category] = filteredItems;
        }
      });
      setFilteredMenuItems(filtered);
    }
  }, [searchQuery, menuByCategory]);
  
  const loadMenu = () => {
    dispatch(fetchMenuByRestaurant({ 
      restaurantId, 
      filters: { category: selectedCategory } 
    }));
  };
  
  const loadCategories = () => {
    dispatch(fetchMenuCategories());
  };
  
  const handleAddToCart = (item) => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to add items to cart');
      navigation.navigate('Login');
      return;
    }
    
    const cartItem = {
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: 1,
      restaurantId: restaurantId,
      image: item.images?.[0] || '',
    };
    
    dispatch(addToCart(cartItem));
    Alert.alert('Success', `${item.name} added to cart`);
  };
  
  const handleCategoryPress = (category) => {
    setSelectedCategory(category);
    dispatch(fetchMenuByRestaurant({ 
      restaurantId, 
      filters: { category } 
    }));
  };
  
  const renderMenuItem = (item) => (
    <View key={item.id} style={styles.menuItem}>
      <Image 
        source={{ uri: item.images?.[0] || 'https://via.placeholder.com/100x100' }} 
        style={styles.menuItemImage}
      />
      <View style={styles.menuItemInfo}>
        <Text style={styles.menuItemName}>{item.name}</Text>
        <Text style={styles.menuItemDescription}>{item.description}</Text>
        <Text style={styles.menuItemPrice}>MMK {item.price.toLocaleString()}</Text>
        <View style={styles.menuItemActions}>
          <TouchableOpacity 
            style={styles.addToCartButton}
            onPress={() => handleAddToCart(item)}
          >
            <Text style={styles.addToCartText}>Add +</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
  
  const renderCategorySection = ({ item: category }) => {
    const categoryItems = filteredMenuItems[category] || [];
    
    if (categoryItems.length === 0) return null;
    
    return (
      <View style={styles.categorySection}>
        <Text style={styles.categoryTitle}>{category}</Text>
        <FlatList
          data={categoryItems}
          renderItem={({ item }) => renderMenuItem(item)}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
        />
      </View>
    );
  };
  
  if (loading && Object.keys(menuByCategory).length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF9505" />
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Menu</Text>
        <TouchableOpacity 
          style={styles.cartButton} 
          onPress={() => navigation.navigate('Cart')}
        >
          <Ionicons name="cart" size={24} color="#333" />
        </TouchableOpacity>
      </View>
      
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search menu items..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#999"
        />
        <Ionicons name="search" size={20} color="#999" style={styles.searchIcon} />
      </View>
      
      {/* Categories */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScroll}
      >
        {categories.map((category) => (
          <TouchableOpacity
            key={category}
            style={[
              styles.categoryTab,
              selectedCategory === category && styles.categoryTabActive
            ]}
            onPress={() => handleCategoryPress(category)}
          >
            <Text style={[
              styles.categoryTabText,
              selectedCategory === category && styles.categoryTabTextActive
            ]}>
              {category}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      {/* Menu Items */}
      <ScrollView style={styles.menuContainer}>
        {Object.keys(filteredMenuItems).length > 0 ? (
          <FlatList
            data={Object.keys(filteredMenuItems)}
            renderItem={renderCategorySection}
            keyExtractor={(item) => item}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.centerContainer}>
            <Text style={styles.noItemsText}>
              {searchQuery ? 'No items found matching your search' : 'No items available in this category'}
            </Text>
          </View>
        )}
      </ScrollView>
      
      {/* Floating Cart Button */}
      {Object.keys(menuByCategory).length > 0 && (
        <TouchableOpacity 
          style={styles.floatingCartButton}
          onPress={() => navigation.navigate('Cart')}
        >
          <View style={styles.cartBadge}>
            <Text style={styles.cartBadgeText}>
              {useSelector(state => state.cart.itemCount) || 0}
            </Text>
          </View>
          <Ionicons name="cart" size={24} color="#fff" />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  cartButton: {
    padding: 8,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 16,
  },
  searchIcon: {
    marginRight: 8,
  },
  categoriesScroll: {
    maxHeight: 50,
    paddingHorizontal: 16,
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  categoryTabActive: {
    backgroundColor: '#FF9505',
  },
  categoryTabText: {
    fontSize: 14,
    color: '#666',
  },
  categoryTabTextActive: {
    color: '#fff',
    fontWeight: '500',
  },
  menuContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  categorySection: {
    marginBottom: 24,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
    marginLeft: 4,
  },
  menuItem: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  menuItemImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 12,
  },
  menuItemInfo: {
    flex: 1,
  },
  menuItemName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  menuItemDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
    lineHeight: 18,
  },
  menuItemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF9505',
    marginBottom: 8,
  },
  menuItemActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  addToCartButton: {
    backgroundColor: '#FF9505',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  addToCartText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  noItemsText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
  floatingCartButton: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FF9505',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FF3B30',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  cartBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default MenuScreen;