import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
  Share,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchOrderById, verifyQRCode } from '../store/slices/ordersSlice';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');

const OrderDetailScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const route = useRoute();
  const { orderId } = route.params;
  
  const { currentOrder, loading } = useSelector((state) => state.orders);
  const { user } = useSelector((state) => state.auth);
  
  const [isVerifying, setIsVerifying] = useState(false);
  
  useEffect(() => {
    loadOrder();
  }, [orderId]);
  
  const loadOrder = () => {
    dispatch(fetchOrderById(orderId));
  };
  
  const handleVerifyQR = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to verify QR code');
      navigation.navigate('Login');
      return;
    }
    
    setIsVerifying(true);
    try {
      const result = await dispatch(verifyQRCode(orderId));
      if (result.payload) {
        Alert.alert('Success', 'QR code verified successfully');
      } else {
        Alert.alert('Error', 'Failed to verify QR code');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to verify QR code');
    } finally {
      setIsVerifying(false);
    }
  };
  
  const handleShareOrder = async () => {
    try {
      const result = await Share.share({
        message: `My order #${currentOrder?.orderNumber} at ${currentOrder?.restaurant?.name}`,
        url: 'https://alan.app/order/' + orderId,
      });
    } catch (error) {
      console.error(error);
    }
  };
  
  const handleTrackOrder = () => {
    // In a real app, this would open a tracking screen
    Alert.alert('Order Tracking', 'Your order is being prepared. You will receive updates when it\'s ready.');
  };
  
  const handleReorder = () => {
    // Navigate to restaurant with pre-filled cart
    navigation.navigate('RestaurantDetail', { 
      restaurantId: currentOrder?.restaurant?.id 
    });
  };
  
  const handleCallRestaurant = () => {
    if (currentOrder?.restaurant?.contact?.phone) {
      Alert.alert(
        'Call Restaurant',
        `Would you like to call ${currentOrder.restaurant.name} at ${currentOrder.restaurant.contact.phone}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Call', 
            onPress: () => {
              // In a real app, this would initiate a phone call
              Alert.alert('Phone Call', `Calling ${currentOrder.restaurant.contact.phone}`);
            }
          }
        ]
      );
    } else {
      Alert.alert('Contact Info', 'Restaurant contact information is not available');
    }
  };
  
  const renderOrderStatus = () => {
    const status = currentOrder?.status || 'pending';
    const statusConfig = {
      'pending': { color: '#FF9505', text: 'Pending', icon: 'time' },
      'confirmed': { color: '#007AFF', text: 'Confirmed', icon: 'checkmark-circle' },
      'preparing': { color: '#FF9505', text: 'Preparing', icon: 'restaurant' },
      'ready': { color: '#4CD964', text: 'Ready', icon: 'checkmark-done' },
      'completed': { color: '#4CD964', text: 'Completed', icon: 'checkmark-circle' },
      'cancelled': { color: '#FF3B30', text: 'Cancelled', icon: 'close-circle' },
      'refunded': { color: '#FF9505', text: 'Refunded', icon: 'refresh-circle' },
    };
    
    const config = statusConfig[status] || statusConfig['pending'];
    
    return (
      <View style={[styles.statusContainer, { backgroundColor: `${config.color}20` }]}>
        <Ionicons name={config.icon} size={24} color={config.color} />
        <Text style={[styles.statusText, { color: config.color }]}>
          {config.text}
        </Text>
      </View>
    );
  };
  
  const renderOrderItem = (item) => (
    <View key={item.menuItem} style={styles.orderItem}>
      <Text style={styles.orderItemName}>{item.name}</Text>
      <Text style={styles.orderItemQuantity}>Qty: {item.quantity}</Text>
      <Text style={styles.orderItemPrice}>
        MMK {(item.price * item.quantity).toLocaleString()}
      </Text>
    </View>
  );
  
  if (loading || !currentOrder) {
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
        <Text style={styles.headerTitle}>Order Details</Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShareOrder}>
          <Ionicons name="share-social" size={24} color="#333" />
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.content}>
        {/* Order Status */}
        <View style={styles.statusSection}>
          {renderOrderStatus()}
          <Text style={styles.orderNumber}>
            Order #{currentOrder.orderNumber}
          </Text>
        </View>
        
        {/* QR Code */}
        {(currentOrder.status === 'confirmed' || currentOrder.status === 'preparing' || currentOrder.status === 'ready') && (
          <View style={styles.qrSection}>
            <Text style={styles.qrTitle}>Show this QR code at the restaurant</Text>
            <View style={styles.qrCodeWrapper}>
              {currentOrder.qrCode ? (
                <Image 
                  source={{ uri: currentOrder.qrCode }} 
                  style={styles.qrCode}
                  resizeMode="contain"
                />
              ) : (
                <QRCode
                  value={JSON.stringify({
                    orderId: currentOrder.orderNumber,
                    restaurant: currentOrder.restaurant?.name || 'Restaurant',
                    total: currentOrder.total,
                    scheduledTime: currentOrder.scheduledTime
                  })}
                  size={200}
                  color="#000"
                  backgroundColor="#fff"
                />
              )}
            </View>
            {(user?.role === 'restaurant_owner' || user?.role === 'admin') && (
              <TouchableOpacity 
                style={styles.verifyButton}
                onPress={handleVerifyQR}
                disabled={isVerifying}
              >
                {isVerifying ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.verifyButtonText}>Verify QR Code</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}
        
        {/* Restaurant Info */}
        <View style={styles.restaurantSection}>
          <Text style={styles.sectionTitle}>Restaurant</Text>
          <View style={styles.restaurantInfo}>
            <Image 
              source={{ 
                uri: currentOrder.restaurant?.images?.coverImage || 'https://via.placeholder.com/100x100' 
              }} 
              style={styles.restaurantImage}
            />
            <View style={styles.restaurantDetails}>
              <Text style={styles.restaurantName}>
                {currentOrder.restaurant?.name || 'Restaurant'}
              </Text>
              <Text style={styles.restaurantAddress}>
                {currentOrder.restaurant?.address?.street}, {currentOrder.restaurant?.address?.township}
              </Text>
              <Text style={styles.restaurantPhone}>
                📞 {currentOrder.restaurant?.contact?.phone || 'N/A'}
              </Text>
            </View>
          </View>
        </View>
        
        {/* Order Items */}
        <View style={styles.itemsSection}>
          <Text style={styles.sectionTitle}>Order Items</Text>
          <View style={styles.itemsContainer}>
            {currentOrder.items?.map(renderOrderItem)}
          </View>
        </View>
        
        {/* Order Details */}
        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>Order Details</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Order Type</Text>
            <Text style={styles.detailValue}>
              {currentOrder.type?.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Scheduled Time</Text>
            <Text style={styles.detailValue}>
              {new Date(currentOrder.scheduledTime).toLocaleString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
          </View>
          
          {currentOrder.tableNumber && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Table Number</Text>
              <Text style={styles.detailValue}>{currentOrder.tableNumber}</Text>
            </View>
          )}
          
          {currentOrder.deliveryAddress && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Delivery Address</Text>
              <Text style={styles.detailValue}>
                {currentOrder.deliveryAddress.street}
              </Text>
            </View>
          )}
          
          {currentOrder.specialInstructions && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Special Instructions</Text>
              <Text style={styles.detailValue}>
                {currentOrder.specialInstructions}
              </Text>
            </View>
          )}
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment Method</Text>
            <Text style={styles.detailValue}>
              {currentOrder.paymentMethod?.toUpperCase()}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment Status</Text>
            <Text style={styles.detailValue}>
              {currentOrder.paymentStatus?.toUpperCase()}
            </Text>
          </View>
        </View>
        
        {/* Order Summary */}
        <View style={styles.summarySection}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>MMK {currentOrder.subtotal?.toLocaleString()}</Text>
          </View>
          
          {currentOrder.tax && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tax</Text>
              <Text style={styles.summaryValue}>MMK {currentOrder.tax?.toLocaleString()}</Text>
            </View>
          )}
          
          {currentOrder.deliveryFee && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Fee</Text>
              <Text style={styles.summaryValue}>MMK {currentOrder.deliveryFee?.toLocaleString()}</Text>
            </View>
          )}
          
          {currentOrder.serviceFee && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Service Fee</Text>
              <Text style={styles.summaryValue}>MMK {currentOrder.serviceFee?.toLocaleString()}</Text>
            </View>
          )}
          
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryTotalLabel}>Total</Text>
            <Text style={styles.summaryTotalValue}>
              MMK {currentOrder.total?.toLocaleString()}
            </Text>
          </View>
        </View>
        
        {/* Actions */}
        <View style={styles.actionsSection}>
          {currentOrder.status === 'completed' && (
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleReorder}
            >
              <Ionicons name="refresh" size={20} color="#fff" />
              <Text style={styles.actionButtonText}>Reorder</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleCallRestaurant}
          >
            <Ionicons name="call" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>Call Restaurant</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={handleTrackOrder}
          >
            <Ionicons name="map" size={20} color="#fff" />
            <Text style={styles.actionButtonText}>Track Order</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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
  shareButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  statusSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    margin: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  orderNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  qrSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    margin: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  qrTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  qrCodeWrapper: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    marginBottom: 20,
  },
  qrCode: {
    width: 200,
    height: 200,
  },
  verifyButton: {
    backgroundColor: '#4CD964',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  restaurantSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  restaurantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  restaurantImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  restaurantDetails: {
    flex: 1,
  },
  restaurantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  restaurantAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  restaurantPhone: {
    fontSize: 14,
    color: '#666',
  },
  itemsSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  itemsContainer: {
    borderWidth: 1,
    borderColor: '#f0f0f0',
    borderRadius: 8,
    padding: 8,
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  orderItemName: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  orderItemQuantity: {
    fontSize: 14,
    color: '#666',
    marginHorizontal: 8,
  },
  orderItemPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF9505',
  },
  detailsSection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
  },
  detailValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  summarySection: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    margin: 16,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  summaryTotalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  summaryTotalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF9505',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 12,
  },
  actionsSection: {
    margin: 16,
    marginBottom: 80,
  },
  actionButton: {
    backgroundColor: '#FF9505',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});

export default OrderDetailScreen;