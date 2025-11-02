import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { logout } from '../store/slices/authSlice';
import { fetchUserOrders } from '../store/slices/ordersSlice';
import { Ionicons } from '@expo/vector-icons';
import moment from 'moment';

const { width } = Dimensions.get('window');

const ProfileScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { orders, loading } = useSelector((state) => state.orders);
  
  const [isEditing, setIsEditing] = useState(false);
  const [editProfile, setEditProfile] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  
  useEffect(() => {
    if (isAuthenticated && user) {
      setEditProfile({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        email: user.email,
      });
      loadOrders();
    }
  }, [isAuthenticated, user]);
  
  const loadOrders = () => {
    dispatch(fetchUserOrders({ page: 1, limit: 10 }));
  };
  
  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          onPress: () => dispatch(logout()),
          style: 'destructive'
        }
      ]
    );
  };
  
  const handleEditProfile = () => {
    if (isEditing) {
      setIsSaving(true);
      // In a real app, this would make an API call to update the profile
      setTimeout(() => {
        setIsSaving(false);
        setIsEditing(false);
        Alert.alert('Success', 'Profile updated successfully');
      }, 1500);
    } else {
      setIsEditing(true);
    }
  };
  
  const handleCancelEdit = () => {
    setEditProfile({
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      email: user.email,
    });
    setIsEditing(false);
  };
  
  const renderProfileInfo = () => (
    <View style={styles.profileInfo}>
      <View style={styles.profileHeader}>
        <Image 
          source={{ 
            uri: user.profileImage || 'https://via.placeholder.com/100x100' 
          }} 
          style={styles.profileImage}
        />
        <View style={styles.profileStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{orders.length}</Text>
            <Text style={styles.statLabel}>Orders</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>4.5</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.profileDetails}>
        <Text style={styles.profileName}>
          {user.firstName} {user.lastName}
        </Text>
        <Text style={styles.profileEmail}>{user.email}</Text>
        <Text style={styles.profilePhone}>{user.phone}</Text>
      </View>
    </View>
  );
  
  const renderEditProfile = () => (
    <View style={styles.profileInfo}>
      <View style={styles.profileHeader}>
        <Image 
          source={{ 
            uri: user.profileImage || 'https://via.placeholder.com/100x100' 
          }} 
          style={styles.profileImage}
        />
        <View style={styles.profileStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{orders.length}</Text>
            <Text style={styles.statLabel}>Orders</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>4.5</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.profileDetails}>
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>First Name</Text>
          <TextInput
            style={styles.textInput}
            value={editProfile.firstName}
            onChangeText={(text) => setEditProfile({...editProfile, firstName: text})}
            editable={isEditing}
          />
        </View>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Last Name</Text>
          <TextInput
            style={styles.textInput}
            value={editProfile.lastName}
            onChangeText={(text) => setEditProfile({...editProfile, lastName: text})}
            editable={isEditing}
          />
        </View>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Email</Text>
          <TextInput
            style={styles.textInput}
            value={editProfile.email}
            onChangeText={(text) => setEditProfile({...editProfile, email: text})}
            editable={isEditing}
            keyboardType="email-address"
          />
        </View>
        
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Phone</Text>
          <TextInput
            style={styles.textInput}
            value={editProfile.phone}
            onChangeText={(text) => setEditProfile({...editProfile, phone: text})}
            editable={isEditing}
            keyboardType="phone-pad"
          />
        </View>
      </View>
    </View>
  );
  
  const renderOrderItem = (order) => (
    <TouchableOpacity 
      key={order.id} 
      style={styles.orderItem}
      onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
    >
      <View style={styles.orderItemHeader}>
        <Text style={styles.orderNumber}>#{order.orderNumber}</Text>
        <Text style={styles.orderDate}>
          {moment(order.createdAt).format('MMM DD, YYYY')}
        </Text>
      </View>
      
      <View style={styles.orderItemInfo}>
        <Text style={styles.orderRestaurant}>{order.restaurant?.name}</Text>
        <Text style={styles.orderType}>
          {order.type?.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}
        </Text>
      </View>
      
      <View style={styles.orderItemFooter}>
        <Text style={styles.orderStatus}>{order.status}</Text>
        <Text style={styles.orderTotal}>MMK {order.total?.toLocaleString()}</Text>
      </View>
    </TouchableOpacity>
  );
  
  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <View style={styles.centerContainer}>
          <Ionicons name="person-outline" size={80} color="#ddd" />
          <Text style={styles.notLoggedInTitle}>Please Login</Text>
          <Text style={styles.notLoggedInText}>
            You need to login to view your profile
          </Text>
          <TouchableOpacity 
            style={styles.loginButton}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginButtonText}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
  
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity style={styles.editButton} onPress={handleEditProfile}>
          {isEditing ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.editButtonText}>
              {isEditing ? 'Saving...' : 'Edit'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.content}>
        {/* Profile Section */}
        <View style={styles.profileSection}>
          {isEditing ? renderEditProfile() : renderProfileInfo()}
          
          {isEditing && (
            <View style={styles.editActions}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={handleCancelEdit}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={handleEditProfile}
                disabled={isSaving}
              >
                <Text style={styles.saveButtonText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        
        {/* Preferences Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          
          <TouchableOpacity style={styles.preferenceItem}>
            <View style={styles.preferenceIcon}>
              <Ionicons name="language" size={20} color="#FF9505" />
            </View>
            <View style={styles.preferenceContent}>
              <Text style={styles.preferenceTitle}>Language</Text>
              <Text style={styles.preferenceValue}>English</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.preferenceItem}>
            <View style={styles.preferenceIcon}>
              <Ionicons name="cash" size={20} color="#FF9505" />
            </View>
            <View style={styles.preferenceContent}>
              <Text style={styles.preferenceTitle}>Currency</Text>
              <Text style={styles.preferenceValue}>MMK (Kyat)</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.preferenceItem}>
            <View style={styles.preferenceIcon}>
              <Ionicons name="notifications" size={20} color="#FF9505" />
            </View>
            <View style={styles.preferenceContent}>
              <Text style={styles.preferenceTitle}>Notifications</Text>
              <Text style={styles.preferenceValue}>Enabled</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        </View>
        
        {/* Orders Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Orders</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Orders')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#FF9505" />
            </View>
          ) : orders.length > 0 ? (
            <View style={styles.ordersContainer}>
              {orders.slice(0, 3).map(renderOrderItem)}
            </View>
          ) : (
            <View style={styles.noOrdersContainer}>
              <Ionicons name="receipt-outline" size={40} color="#ddd" />
              <Text style={styles.noOrdersText}>No orders yet</Text>
              <Text style={styles.noOrdersSubtext}>
                Browse restaurants and place your first order!
              </Text>
              <TouchableOpacity 
                style={styles.browseButton}
                onPress={() => navigation.navigate('Home')}
              >
                <Text style={styles.browseButtonText}>Browse Restaurants</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        
        {/* Admin Section - Only show for admin users */}
        {user?.role === 'admin' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Admin Settings</Text>
            
            <TouchableOpacity
              style={styles.preferenceItem}
              onPress={() => navigation.navigate('AdminPasswordChange')}
            >
              <View style={styles.preferenceIcon}>
                <Ionicons name="lock-closed" size={20} color="#FF9505" />
              </View>
              <View style={styles.preferenceContent}>
                <Text style={styles.preferenceTitle}>Change Password</Text>
                <Text style={styles.preferenceValue}>Update your admin password</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#999" />
            </TouchableOpacity>
          </View>
        )}
        
        {/* Support Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Support</Text>
          
          <TouchableOpacity style={styles.supportItem}>
            <View style={styles.supportIcon}>
              <Ionicons name="help-circle" size={20} color="#FF9505" />
            </View>
            <Text style={styles.supportText}>Help Center</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.supportItem}>
            <View style={styles.supportIcon}>
              <Ionicons name="chatbubbles" size={20} color="#FF9505" />
            </View>
            <Text style={styles.supportText}>Contact Support</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.supportItem}>
            <View style={styles.supportIcon}>
              <Ionicons name="document-text" size={20} color="#FF9505" />
            </View>
            <Text style={styles.supportText}>Terms & Conditions</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.supportItem}>
            <View style={styles.supportIcon}>
              <Ionicons name="shield-checkmark" size={20} color="#FF9505" />
            </View>
            <Text style={styles.supportText}>Privacy Policy</Text>
            <Ionicons name="chevron-forward" size={20} color="#999" />
          </TouchableOpacity>
        </View>
        
        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
        
        <View style={styles.spacer} />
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
    padding: 20,
  },
  notLoggedInTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  notLoggedInText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  loginButton: {
    backgroundColor: '#FF9505',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  editButton: {
    backgroundColor: '#FF9505',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  editButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  profileSection: {
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileInfo: {
    alignItems: 'center',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  profileStats: {
    flexDirection: 'row',
  },
  statItem: {
    alignItems: 'center',
    marginRight: 24,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FF9505',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  profileDetails: {
    width: '100%',
  },
  profileName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
    textAlign: 'center',
  },
  profileEmail: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
    textAlign: 'center',
  },
  profilePhone: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginRight: 8,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#FF9505',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginLeft: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  section: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAllText: {
    fontSize: 14,
    color: '#FF9505',
    fontWeight: '500',
  },
  inputContainer: {
    marginBottom: 16,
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
    fontSize: 16,
    color: '#333',
    backgroundColor: '#f8f8f8',
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  preferenceIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF5E6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  preferenceContent: {
    flex: 1,
  },
  preferenceTitle: {
    fontSize: 16,
    color: '#333',
    marginBottom: 2,
  },
  preferenceValue: {
    fontSize: 14,
    color: '#666',
  },
  ordersContainer: {
    marginBottom: 16,
  },
  orderItem: {
    backgroundColor: '#f8f8f8',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  orderItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  orderDate: {
    fontSize: 14,
    color: '#666',
  },
  orderItemInfo: {
    marginBottom: 8,
  },
  orderRestaurant: {
    fontSize: 16,
    color: '#333',
    marginBottom: 2,
  },
  orderType: {
    fontSize: 14,
    color: '#666',
  },
  orderItemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderStatus: {
    fontSize: 14,
    color: '#FF9505',
    fontWeight: '500',
  },
  orderTotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  loadingContainer: {
    paddingVertical: 20,
  },
  noOrdersContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noOrdersText: {
    fontSize: 16,
    color: '#666',
    marginTop: 10,
    marginBottom: 5,
  },
  noOrdersSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 20,
  },
  browseButton: {
    backgroundColor: '#FF9505',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  browseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  supportItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  supportIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF5E6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  supportText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  logoutButton: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF3B30',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logoutButtonText: {
    color: '#FF3B30',
    fontSize: 16,
    fontWeight: 'bold',
  },
  spacer: {
    height: 100,
  },
});

export default ProfileScreen;