import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Dimensions,
  Share,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchRestaurantById } from '../store/slices/restaurantsSlice';
import { fetchMenuByRestaurant } from '../store/slices/menuSlice';
import { addToCart } from '../store/slices/cartSlice';

const { width } = Dimensions.get('window');

const RestaurantDetailScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const route = useRoute();
  const { restaurantId } = route.params;
  
  const { currentRestaurant } = useSelector((state) => state.restaurants);
  const { menuByCategory, categories, loading } = useSelector((state) => state.menu);
  const { user } = useSelector((state) => state.auth);
  
  const [selectedCategory, setSelectedCategory] = useState('Appetizers');

  useEffect(() => {
    loadRestaurant();
    loadMenu();
  }, [restaurantId]);

  const loadRestaurant = () => {
    dispatch(fetchRestaurantById(restaurantId));
  };

  const loadMenu = () => {
    dispatch(fetchMenuByRestaurant({ 
      restaurantId, 
      filters: { category: selectedCategory } 
    }));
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

  const handleBookNow = () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to book a table');
      navigation.navigate('Login');
      return;
    }
    navigation.navigate('Order', { restaurantId });
  };

  const handleShare = async () => {
    try {
      const result = await Share.share({
        message: `Check out ${currentRestaurant?.name} on ALAN!`,
        url: 'https://alan.app/restaurant/' + restaurantId,
      });
    } catch (error) {
      console.error(error);
    }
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

  if (loading || !currentRestaurant) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF9505" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Restaurant Header Image */}
      <Image 
        source={{ uri: currentRestaurant.images?.coverImage || 'https://via.placeholder.com/400x200' }} 
        style={styles.headerImage}
      />

      {/* Restaurant Info Overlay */}
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
            <Text style={styles.actionIcon}>🔗</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Text style={styles.actionIcon}>❤️</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content}>
        {/* Restaurant Basic Info */}
        <View style={styles.infoSection}>
          <Text style={styles.restaurantName}>{currentRestaurant.name}</Text>
          <Text style={styles.restaurantCategory}>{currentRestaurant.category}</Text>
          
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>⭐</Text>
              <Text style={styles.statText}>{currentRestaurant.rating?.average || 0} ({currentRestaurant.rating?.count || 0})</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>📍</Text>
              <Text style={styles.statText}>{Math.round(Math.random() * 5 + 1)} km away</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statIcon}>⏱️</Text>
              <Text style={styles.statText}>{currentRestaurant.averageDeliveryTime || 30} min</Text>
            </View>
          </View>

          <View style={styles.servicesContainer}>
            <Text style={styles.servicesLabel}>Services:</Text>
            <View style={styles.servicesList}>
              {currentRestaurant.services?.dineIn && (
                <Text style={styles.serviceTag}>Dine-in</Text>
              )}
              {currentRestaurant.services?.takeaway && (
                <Text style={styles.serviceTag}>Takeaway</Text>
              )}
              {currentRestaurant.services?.delivery && (
                <Text style={styles.serviceTag}>Delivery</Text>
              )}
            </View>
          </View>

          <View style={styles.addressContainer}>
            <Text style={styles.addressLabel}>Address:</Text>
            <Text style={styles.addressText}>
              {currentRestaurant.address?.street}, {currentRestaurant.address?.township}, {currentRestaurant.address?.city}
            </Text>
          </View>

          <View style={styles.contactContainer}>
            <Text style={styles.contactLabel}>Contact:</Text>
            <Text style={styles.contactText}>
              📞 {currentRestaurant.contact?.phone}
            </Text>
            {currentRestaurant.contact?.email && (
              <Text style={styles.contactText}>
                📧 {currentRestaurant.contact?.email}
              </Text>
            )}
          </View>

          <TouchableOpacity style={styles.bookNowButton} onPress={handleBookNow}>
            <Text style={styles.bookNowText}>Book Now</Text>
          </TouchableOpacity>
        </View>

        {/* Menu Section */}
        <View style={styles.menuSection}>
          <View style={styles.menuHeader}>
            <Text style={styles.menuTitle}>Menu</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Menu', { restaurantId })}>
              <Text style={styles.seeAllMenu}>See All</Text>
            </TouchableOpacity>
          </View>

          {/* Category Tabs */}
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
                onPress={() => {
                  setSelectedCategory(category);
                  dispatch(fetchMenuByRestaurant({ 
                    restaurantId, 
                    filters: { category } 
                  }));
                }}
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
          <View style={styles.menuItems}>
            {menuByCategory[selectedCategory]?.map(renderMenuItem) || (
              <Text style={styles.noMenuItems}>No items in this category</Text>
            )}
          </View>
        </View>

        {/* Reviews Section */}
        <View style={styles.reviewsSection}>
          <View style={styles.reviewsHeader}>
            <Text style={styles.reviewsTitle}>Reviews</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Reviews', { restaurantId })}>
              <Text style={styles.seeAllReviews}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <Text style={styles.reviewerName}>John Doe</Text>
              <Text style={styles.reviewRating}>⭐⭐⭐⭐⭐</Text>
            </View>
            <Text style={styles.reviewText}>
              Amazing food and great service! The ambiance is perfect for a family dinner.
            </Text>
            <Text style={styles.reviewDate}>2 days ago</Text>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.navIcon}>🏠</Text>
          <Text style={styles.navText}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Orders')}>
          <Text style={styles.navIcon}>📋</Text>
          <Text style={styles.navText}>Orders</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Profile')}>
          <Text style={styles.navIcon}>👤</Text>
          <Text style={styles.navText}>Profile</Text>
        </TouchableOpacity>
      </View>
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
  headerImage: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backIcon: {
    fontSize: 20,
    color: '#333',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 20,
  },
  content: {
    flex: 1,
  },
  infoSection: {
    padding: 16,
    backgroundColor: '#fff',
    marginBottom: 2,
  },
  restaurantName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  restaurantCategory: {
    fontSize: 16,
    color: '#FF9505',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  statText: {
    fontSize: 14,
    color: '#666',
  },
  servicesContainer: {
    marginBottom: 16,
  },
  servicesLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  servicesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  serviceTag: {
    fontSize: 12,
    color: '#FF9505',
    backgroundColor: '#FFF5E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  addressContainer: {
    marginBottom: 16,
  },
  addressLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  contactContainer: {
    marginBottom: 20,
  },
  contactLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  contactText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  bookNowButton: {
    backgroundColor: '#FF9505',
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookNowText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  menuSection: {
    backgroundColor: '#fff',
    marginBottom: 2,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  menuTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAllMenu: {
    fontSize: 14,
    color: '#FF9505',
  },
  categoriesScroll: {
    maxHeight: 50,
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
  menuItems: {
    padding: 16,
  },
  menuItem: {
    flexDirection: 'row',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    paddingBottom: 16,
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
  noMenuItems: {
    textAlign: 'center',
    color: '#666',
    marginTop: 20,
  },
  reviewsSection: {
    backgroundColor: '#fff',
    padding: 16,
  },
  reviewsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  reviewsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAllReviews: {
    fontSize: 14,
    color: '#FF9505',
  },
  reviewCard: {
    backgroundColor: '#f8f8f8',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reviewerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  reviewRating: {
    fontSize: 14,
    color: '#FF9505',
  },
  reviewText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  reviewDate: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingVertical: 8,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  navIcon: {
    fontSize: 20,
    marginBottom: 2,
  },
  navText: {
    fontSize: 10,
    color: '#666',
  },
});

export default RestaurantDetailScreen;