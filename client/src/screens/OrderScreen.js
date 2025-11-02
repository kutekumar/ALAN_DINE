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
  TextInput,
  DatePickerIOS,
  TimePickerIOS,
  Platform,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { createOrder } from '../store/slices/ordersSlice';
import { clearCart } from '../store/slices/cartSlice';
import { Ionicons } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';

const { width } = Dimensions.get('window');

const OrderScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const route = useRoute();
  
  const { user } = useSelector((state) => state.auth);
  const { cart } = useSelector((state) => state.cart);
  
  const routeParams = route.params || {};
  const {
    items = cart.items || [],
    total = cart.total || 0,
    deliveryAddress = '',
    specialInstructions = '',
    paymentMethod = 'kbzpay',
    restaurantId
  } = routeParams;
  
  const [orderType, setOrderType] = useState('delivery');
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [scheduledTime, setScheduledTime] = useState(new Date());
  const [tableNumber, setTableNumber] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [orderData, setOrderData] = useState(null);
  
  useEffect(() => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to place an order');
      navigation.navigate('Login');
    }
  }, [user, navigation]);
  
  useEffect(() => {
    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Your cart is empty');
      navigation.navigate('Cart');
    }
  }, [items, navigation]);
  
  const handlePlaceOrder = async () => {
    if (!user) {
      Alert.alert('Login Required', 'Please login to place an order');
      return;
    }
    
    if (items.length === 0) {
      Alert.alert('Empty Cart', 'Your cart is empty');
      return;
    }
    
    setIsProcessing(true);
    
    try {
      // Combine date and time
      const scheduledDateTime = new Date(scheduledDate);
      scheduledDateTime.setHours(scheduledTime.getHours());
      scheduledDateTime.setMinutes(scheduledTime.getMinutes());
      
      const orderData = {
        restaurant: restaurantId,
        items: items.map(item => ({
          menuItem: item.id,
          quantity: item.quantity,
          notes: ''
        })),
        type: orderType,
        scheduledTime: scheduledDateTime.toISOString(),
        paymentMethod,
        tableNumber: orderType === 'dine-in' ? tableNumber : null,
        deliveryAddress: orderType === 'delivery' ? {
          street: deliveryAddress,
          city: 'Yangon',
          township: 'Yangon',
          instructions: specialInstructions
        } : null,
        specialInstructions
      };
      
      const result = await dispatch(createOrder(orderData));
      
      if (result.payload) {
        setOrderSuccess(true);
        setOrderData(result.payload.order);
        
        // Clear cart after successful order
        dispatch(clearCart());
      } else {
        Alert.alert('Order Failed', 'Failed to place your order. Please try again.');
      }
    } catch (error) {
      console.error('Order error:', error);
      Alert.alert('Order Failed', 'Failed to place your order. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };
  
  const handleBackToCart = () => {
    navigation.navigate('Cart');
  };
  
  if (orderSuccess && orderData) {
    return (
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.navigate('Home')}>
            <Ionicons name="home" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Order Confirmed</Text>
          <View style={{ width: 24 }} />
        </View>
        
        {/* Success Message */}
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle" size={60} color="#4CD964" />
          </View>
          <Text style={styles.successTitle}>Order Confirmed!</Text>
          <Text style={styles.successSubtitle}>
            Your order #{orderData.orderNumber} has been placed successfully
          </Text>
        </View>
        
        {/* QR Code */}
        <View style={styles.qrContainer}>
          <Text style={styles.qrTitle}>Show this QR code at the restaurant</Text>
          <View style={styles.qrCodeWrapper}>
            {orderData.qrCode ? (
              <Image 
                source={{ uri: orderData.qrCode }} 
                style={styles.qrCode}
                resizeMode="contain"
              />
            ) : (
              <QRCode
                value={JSON.stringify({
                  orderId: orderData.orderNumber,
                  restaurant: orderData.restaurant?.name || 'Restaurant',
                  total: orderData.total,
                  scheduledTime: orderData.scheduledTime
                })}
                size={200}
                color="#000"
                backgroundColor="#fff"
              />
            )}
          </View>
        </View>
        
        {/* Order Details */}
        <View style={styles.orderDetailsContainer}>
          <Text style={styles.sectionTitle}>Order Details</Text>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Order Number</Text>
            <Text style={styles.detailValue}>{orderData.orderNumber}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Restaurant</Text>
            <Text style={styles.detailValue}>{orderData.restaurant?.name || 'Restaurant'}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Order Type</Text>
            <Text style={styles.detailValue}>{orderData.type}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Scheduled Time</Text>
            <Text style={styles.detailValue}>
              {new Date(orderData.scheduledTime).toLocaleString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total Amount</Text>
            <Text style={styles.detailValue}>MMK {orderData.total.toLocaleString()}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Payment Method</Text>
            <Text style={styles.detailValue}>{orderData.paymentMethod}</Text>
          </View>
        </View>
        
        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.trackButton}
            onPress={() => navigation.navigate('OrderDetail', { orderId: orderData.id })}
          >
            <Text style={styles.trackButtonText}>Track Order</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.homeButton}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.homeButtonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackToCart}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Confirm Order</Text>
        <View style={{ width: 24 }} />
      </View>
      
      <ScrollView style={styles.content}>
        {/* Order Items */}
        <View style={styles.orderItemsContainer}>
          <Text style={styles.sectionTitle}>Order Items</Text>
          {items.map((item) => (
            <View key={item.id} style={styles.orderItem}>
              <Text style={styles.orderItemName}>{item.name}</Text>
              <Text style={styles.orderItemQuantity}>Qty: {item.quantity}</Text>
              <Text style={styles.orderItemPrice}>
                MMK {(item.price * item.quantity).toLocaleString()}
              </Text>
            </View>
          ))}
        </View>
        
        {/* Order Type */}
        <View style={styles.orderTypeContainer}>
          <Text style={styles.sectionTitle}>Order Type</Text>
          <View style={styles.orderTypeOptions}>
            <TouchableOpacity
              style={[
                orderType === 'dine-in' ? styles.orderTypeActive : styles.orderTypeInactive,
                styles.orderTypeButton
              ]}
              onPress={() => setOrderType('dine-in')}
            >
              <Text style={[
                orderType === 'dine-in' ? styles.orderTypeTextActive : styles.orderTypeTextInactive
              ]}>
                Dine-in
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                orderType === 'delivery' ? styles.orderTypeActive : styles.orderTypeInactive,
                styles.orderTypeButton
              ]}
              onPress={() => setOrderType('delivery')}
            >
              <Text style={[
                orderType === 'delivery' ? styles.orderTypeTextActive : styles.orderTypeTextInactive
              ]}>
                Delivery
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                orderType === 'takeaway' ? styles.orderTypeActive : styles.orderTypeInactive,
                styles.orderTypeButton
              ]}
              onPress={() => setOrderType('takeaway')}
            >
              <Text style={[
                orderType === 'takeaway' ? styles.orderTypeTextActive : styles.orderTypeTextInactive
              ]}>
                Takeaway
              </Text>
            </TouchableOpacity>
          </View>
          
          {orderType === 'dine-in' && (
            <View style={styles.tableNumberContainer}>
              <Text style={styles.inputLabel}>Table Number</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Enter table number"
                value={tableNumber}
                onChangeText={setTableNumber}
                keyboardType="numeric"
              />
            </View>
          )}
        </View>
        
        {/* Schedule */}
        <View style={styles.scheduleContainer}>
          <Text style={styles.sectionTitle}>Schedule</Text>
          
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleLabel}>Date</Text>
            <TouchableOpacity
              style={styles.scheduleButton}
              onPress={() => {}}
            >
              <Text style={styles.scheduleButtonText}>
                {scheduledDate.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric'
                })}
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleLabel}>Time</Text>
            <TouchableOpacity
              style={styles.scheduleButton}
              onPress={() => {}}
            >
              <Text style={styles.scheduleButtonText}>
                {scheduledTime.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Delivery Address */}
        {orderType === 'delivery' && (
          <View style={styles.deliveryContainer}>
            <Text style={styles.sectionTitle}>Delivery Address</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter your delivery address"
              value={deliveryAddress}
              onChangeText={setDeliveryAddress}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>
        )}
        
        {/* Special Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.sectionTitle}>Special Instructions</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Any special instructions for the restaurant"
            value={specialInstructions}
            onChangeText={setSpecialInstructions}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        </View>
        
        {/* Payment Method */}
        <View style={styles.paymentContainer}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <View style={styles.paymentMethods}>
            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === 'mpesa' && styles.paymentMethodActive
              ]}
              onPress={() => setPaymentMethod('mpesa')}
            >
              <Text style={styles.paymentMethodName}>M-Pesa</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === 'kbzpay' && styles.paymentMethodActive
              ]}
              onPress={() => setPaymentMethod('kbzpay')}
            >
              <Text style={styles.paymentMethodName}>KBZPay</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === 'wavepay' && styles.paymentMethodActive
              ]}
              onPress={() => setPaymentMethod('wavepay')}
            >
              <Text style={styles.paymentMethodName}>WavePay</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === 'card' && styles.paymentMethodActive
              ]}
              onPress={() => setPaymentMethod('card')}
            >
              <Text style={styles.paymentMethodName}>Credit/Debit Card</Text>
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Order Summary */}
        <View style={styles.summaryContainer}>
          <Text style={styles.sectionTitle}>Order Summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>MMK {total.toLocaleString()}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Delivery Fee</Text>
            <Text style={styles.summaryValue}>MMK {orderType === 'delivery' ? '1,500' : '0'}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Service Fee (2%)</Text>
            <Text style={styles.summaryValue}>MMK {Math.round(total * 0.02).toLocaleString()}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tax (5%)</Text>
            <Text style={styles.summaryValue}>MMK {Math.round(total * 0.05).toLocaleString()}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.summaryTotalLabel}>Total</Text>
            <Text style={styles.summaryTotalValue}>
              MMK {(total + (orderType === 'delivery' ? 1500 : 0) + Math.round(total * 0.02) + Math.round(total * 0.05)).toLocaleString()}
            </Text>
          </View>
        </View>
      </ScrollView>
      
      {/* Place Order Button */}
      <TouchableOpacity 
        style={styles.placeOrderButton}
        onPress={handlePlaceOrder}
        disabled={isProcessing}
      >
        {isProcessing ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Text style={styles.placeOrderButtonText}>
            Place Order
          </Text>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8',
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
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  orderItemsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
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
  orderTypeContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  orderTypeOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  orderTypeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  orderTypeActive: {
    backgroundColor: '#FF9505',
  },
  orderTypeInactive: {
    backgroundColor: '#f0f0f0',
  },
  orderTypeTextActive: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  orderTypeTextInactive: {
    color: '#666',
    fontSize: 16,
  },
  tableNumberContainer: {
    marginTop: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#333',
    backgroundColor: '#f8f8f8',
  },
  scheduleContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  scheduleLabel: {
    fontSize: 16,
    color: '#333',
  },
  scheduleButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  scheduleButtonText: {
    fontSize: 16,
    color: '#333',
  },
  deliveryContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  instructionsContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  paymentContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  paymentMethod: {
    width: '48%',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
    marginBottom: 8,
    marginRight: '4%',
  },
  paymentMethodActive: {
    backgroundColor: '#FFF5E6',
    borderWidth: 1,
    borderColor: '#FF9505',
  },
  paymentMethodName: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  summaryContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 80,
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
  placeOrderButton: {
    backgroundColor: '#FF9505',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  placeOrderButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Success screen styles
  successContainer: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  successIcon: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  qrContainer: {
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 12,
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
  },
  qrCode: {
    width: 200,
    height: 200,
  },
  orderDetailsContainer: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 12,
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
  actionButtons: {
    margin: 16,
  },
  trackButton: {
    backgroundColor: '#FF9505',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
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
  trackButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  homeButton: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF9505',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  homeButtonText: {
    color: '#FF9505',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default OrderScreen;