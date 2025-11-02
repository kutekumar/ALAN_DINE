import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  ScrollView,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { fetchRestaurants } from '../store/slices/restaurantsSlice';
import { fetchMenuCategories } from '../store/slices/menuSlice';
import useHaptics from '../hooks/useHaptics';

const { width } = Dimensions.get('window');

const HomeScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const {
    restaurants,
    loading,
    error,
    filters,
    pagination
  } = useSelector((state) => state.restaurants);
  
  const { categories } = useSelector((state) => state.menu);
  const [refreshing, setRefreshing] = useState(false);
  const { triggerImpactLight, triggerSuccess } = useHaptics();

  useEffect(() => {
    loadRestaurants();
    loadCategories();
  }, []);

  const loadRestaurants = () => {
    dispatch(fetchRestaurants({ page: 1, limit: 10, filters }));
  };

  const loadCategories = () => {
    dispatch(fetchMenuCategories());
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadRestaurants();
    loadCategories();
    setTimeout(() => setRefreshing(false), 2000);
  };

  const handleRestaurantPress = (restaurant) => {
    triggerImpactLight();
    navigation.navigate('RestaurantDetail', { restaurantId: restaurant.id });
  };

  const handleCategoryPress = (category) => {
    triggerImpactLight();
    navigation.navigate('Search', { category });
  };

  const renderRestaurant = ({ item }) => (
    <TouchableOpacity style={styles.restaurantCard} onPress={() => handleRestaurantPress(item)}>
      <Image 
        source={{ uri: item.images?.coverImage || 'https://via.placeholder.com/300x200' }} 
        style={styles.restaurantImage}
      />
      <View style={styles.restaurantInfo}>
        <Text style={styles.restaurantName}>{item.name}</Text>
        <Text style={styles.restaurantCategory}>{item.category}</Text>
        <View style={styles.restaurantStats}>
          <Text style={styles.rating}>
            ⭐ {item.rating?.average || 0} ({item.rating?.count || 0})
          </Text>
          <Text style={styles.distance}>
            📍 {Math.round(Math.random() * 5 + 1)} km
          </Text>
        </View>
        <View style={styles.services}>
          {item.services?.dineIn && <Text style={styles.serviceTag}>Dine-in</Text>}
          {item.services?.takeaway && <Text style={styles.serviceTag}>Takeaway</Text>}
          {item.services?.delivery && <Text style={styles.serviceTag}>Delivery</Text>}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderCategory = ({ item }) => (
    <TouchableOpacity 
      style={styles.categoryCard} 
      onPress={() => handleCategoryPress(item)}
    >
      <Text style={styles.categoryName}>{item}</Text>
    </TouchableOpacity>
  );

  if (loading && restaurants.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#FF9505" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      contentInsetAdjustmentBehavior="automatic"
    >
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TouchableOpacity
          style={styles.searchBar}
          onPress={() => {
            triggerImpactLight();
            navigation.navigate('Search');
          }}
          activeOpacity={0.8}
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchPlaceholder}>Search restaurants, food...</Text>
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <TouchableOpacity
            onPress={() => {
              triggerImpactLight();
              navigation.navigate('Categories');
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={categories.slice(0, 8)}
          renderItem={renderCategory}
          keyExtractor={(item) => item}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoriesList}
        />
      </View>

      {/* Featured Restaurants */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Featured Restaurants</Text>
          <TouchableOpacity
            onPress={() => {
              triggerImpactLight();
              navigation.navigate('Restaurants');
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>
        {restaurants.length > 0 ? (
          <FlatList
            data={restaurants}
            renderItem={renderRestaurant}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
            }
          />
        ) : (
          <View style={styles.centerContainer}>
            <Text style={styles.noDataText}>No restaurants found</Text>
          </View>
        )}
      </View>

      {/* Spacer for bottom navigation */}
      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
  },
  contentContainer: {
    paddingBottom: 80, // Space for bottom tabs
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchIcon: {
    fontSize: 20,
  },
  cartIcon: {
    fontSize: 20,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 16,
    color: '#999',
    marginLeft: 8,
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAll: {
    fontSize: 14,
    color: '#FF9505',
    fontWeight: '500',
  },
  categoriesList: {
    paddingLeft: 4,
  },
  categoryCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  categoryName: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  restaurantCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#f0f0f0',
  },
  restaurantImage: {
    width: 100,
    height: 100,
    resizeMode: 'cover',
  },
  restaurantInfo: {
    flex: 1,
    padding: 12,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  restaurantCategory: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  restaurantStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  rating: {
    fontSize: 12,
    color: '#FF9505',
  },
  distance: {
    fontSize: 12,
    color: '#666',
  },
  services: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  serviceTag: {
    fontSize: 10,
    color: '#FF9505',
    backgroundColor: '#FFF5E6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  noDataText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 20,
  },
  bottomSpacer: {
    height: 80,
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

export default HomeScreen;