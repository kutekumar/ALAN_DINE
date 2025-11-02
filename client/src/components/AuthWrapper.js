import React, { useEffect, useState, Component, ErrorBoundary } from 'react';
import { View, ActivityIndicator, Image, Text, StyleSheet, Alert } from 'react-native';
import { useSelector } from 'react-redux';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import Logo from './Logo';

// Error Boundary component to catch errors
class ErrorBoundaryComponent extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Something went wrong</Text>
          <Text style={styles.errorSubText}>Please restart the app</Text>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  errorText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  errorSubText: {
    fontSize: 14,
    color: '#666',
  },
});

// Import screens
import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import VerificationScreen from '../screens/auth/VerificationScreen';
import AdminPasswordChangeScreen from '../screens/auth/AdminPasswordChangeScreen';
import HomeScreen from '../screens/HomeScreen';
import RestaurantDetailScreen from '../screens/RestaurantDetailScreen';
import MenuScreen from '../screens/MenuScreen';
import CartScreen from '../screens/CartScreen';
import OrderScreen from '../screens/OrderScreen';
import OrderDetailScreen from '../screens/OrderDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';

// Stack Navigator for Auth Flow
const AuthStack = createStackNavigator();

const AuthStackScreen = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false }}>
    <AuthStack.Screen name="Splash" component={SplashScreen} />
    <AuthStack.Screen name="Login" component={LoginScreen} />
    <AuthStack.Screen name="Register" component={RegisterScreen} />
    <AuthStack.Screen name="Verification" component={VerificationScreen} />
    <AuthStack.Screen name="AdminPasswordChange" component={AdminPasswordChangeScreen} />
  </AuthStack.Navigator>
);

// Stack Navigator for Main App
const AppStack = createStackNavigator();

const AppStackScreen = () => (
  <AppStack.Navigator
    screenOptions={{
      headerStyle: {
        backgroundColor: '#FF9505',
      },
      headerTintColor: '#fff',
      headerTitleStyle: {
        fontWeight: 'bold',
      },
    }}
  >
    <AppStack.Screen
      name="Home"
      component={HomeScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
    <AppStack.Screen
      name="RestaurantDetail"
      component={RestaurantDetailScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
    <AppStack.Screen
      name="Menu"
      component={MenuScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
    <AppStack.Screen
      name="Cart"
      component={CartScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
    <AppStack.Screen
      name="Order"
      component={OrderScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
    <AppStack.Screen
      name="OrderDetail"
      component={OrderDetailScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
    <AppStack.Screen
      name="Profile"
      component={ProfileScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
    <AppStack.Screen
      name="AdminPasswordChange"
      component={AdminPasswordChangeScreen}
      options={{
        headerTitle: () => <Logo size="small" />,
        headerLargeTitle: true,
        headerTransparent: true,
        headerLargeTitleStyle: {
          fontWeight: 'bold',
          fontSize: 34,
          color: '#333',
        },
        headerStyle: {
          backgroundColor: 'transparent',
        },
        headerTintColor: '#333',
      }}
    />
  </AppStack.Navigator>
);

// Bottom Tab Navigator
import LiquidGlassTabNavigator from './LiquidGlassTabNavigator';

const TabNavigator = () => (
  <LiquidGlassTabNavigator>
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Orders" component={OrderScreen} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </LiquidGlassTabNavigator>
);

const AuthWrapper = () => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check if user is authenticated (this simulates checking for a stored token)
    const checkAuth = async () => {
      console.log('AuthWrapper: Checking authentication...');
      console.log('AuthWrapper: Current auth state:', { isAuthenticated, user });
      
      // In a real app, you would check for a valid token here
      // For now, we'll just set a timeout to simulate the check
      setTimeout(() => {
        console.log('AuthWrapper: Authentication check complete');
        setIsLoading(false);
      }, 1000);
    };

    checkAuth();
  }, [isAuthenticated, user]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#FF9505" />
      </View>
    );
  }

  console.log('AuthWrapper: Rendering with auth state:', { isAuthenticated, user });

  return (
    <ErrorBoundaryComponent>
      <NavigationContainer
        onStateChange={(state) => {
          console.log('NavigationContainer: State changed:', state);
        }}
        fallback={<View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ActivityIndicator size="large" color="#FF9505" /></View>}
      >
        <StatusBar style="auto" />
        {isAuthenticated ? (
          <TabNavigator />
        ) : (
          <AuthStackScreen />
        )}
      </NavigationContainer>
    </ErrorBoundaryComponent>
  );
};

export default AuthWrapper;