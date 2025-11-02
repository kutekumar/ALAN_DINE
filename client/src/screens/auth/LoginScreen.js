import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  TouchableWithoutFeedback,
  AppState,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { login } from '../../store/slices/authSlice';
import useHaptics from '../../hooks/useHaptics';
import Logo from '../../components/Logo';

const LoginScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isConnected, setIsConnected] = useState(true);
  const [localLoading, setLocalLoading] = useState(false);
  
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { isLoading, error } = useSelector((state) => state.auth);
  const { triggerImpactLight, triggerSuccess } = useHaptics();

  // Debug logging
  useEffect(() => {
    console.log('LoginScreen Redux state:', { isLoading, error });
  }, [isLoading, error]);

  // Check network connectivity
  useEffect(() => {
    const appStateListener = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active') {
        // App came to foreground, check connectivity
        checkConnectivity();
      }
    });

    return () => {
      appStateListener.remove();
    };
  }, []);

  const getLocalIpAddress = () => {
    // In a real app, you would get the actual IP address
    // For now, we'll use common local IP addresses
    const commonIps = [
      '192.168.1.100',
      '192.168.1.1',
      '192.168.0.100',
      '192.168.0.1'
    ];
    return commonIps[Math.floor(Math.random() * commonIps.length)];
  };

  const checkConnectivity = () => {
    // Simple connectivity check - in a real app you might use NetInfo
    setIsConnected(true); // Assume connected for now, add proper check if needed
  };

  const testConnection = async () => {
    const urls = [];
    
    if (Platform.OS === 'android') {
      urls.push('http://10.0.2.2:5001/api/debug'); // Android emulator
    } else {
      // For iOS, try different connection methods
      urls.push('http://192.168.1.8:5001/api/debug'); // Try your computer's IP
      urls.push('http://192.168.1.100:5001/api/debug'); // Try common local IP
      urls.push('http://192.168.1.1:5001/api/debug'); // Try router IP
      urls.push('http://192.168.0.100:5001/api/debug'); // Try another common IP
      urls.push('http://127.0.0.1:5001/api/debug'); // Try localhost
      urls.push('http://localhost:5001/api/debug'); // Try localhost
    }
    
    for (const url of urls) {
      try {
        console.log(`Testing API connection to: ${url}`);
        // Use timeout to prevent hanging
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 3 second timeout per URL
        
        const response = await fetch(url, {
          method: 'GET',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Connection test result:', data);
        return true;
      } catch (error) {
        console.error(`Connection test failed for ${url}:`, error);
        if (error.name === 'AbortError') {
          console.error(`Connection test timed out for ${url}`);
        }
        // Continue to next URL
      }
    }
    
    console.error('All connection attempts failed');
    return false;
  };

  const handleLogin = async () => {
    triggerImpactLight();
    setLoginError('');
    setLocalLoading(true);
    
    console.log('Login attempt with:', { email, password });
    console.log('Current loading state:', isLoading);
    
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      setLocalLoading(false);
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      setLocalLoading(false);
      return;
    }

    if (!isConnected) {
      Alert.alert('Connection Error', 'Please check your internet connection and try again.');
      setLocalLoading(false);
      return;
    }

    // Test connection first
    const connectionOk = await testConnection();
    if (!connectionOk) {
      setLoginError('Cannot connect to server. Please make sure the server is running.');
      setLocalLoading(false);
      return;
    }

    try {
      console.log('Dispatching login action...');
      const result = await dispatch(login({ email, password }));
      console.log('Login result:', result);
      
      if (result.meta?.requestStatus === 'fulfilled') {
        triggerSuccess();
        console.log('Login successful, navigating to Home...');
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home' }],
        });
      } else {
        console.log('Login not fulfilled:', result);
        const errorMessage = result.payload || 'Login failed. Please try again.';
        setLoginError(errorMessage);
        Alert.alert('Login Failed', errorMessage);
      }
    } catch (error) {
      console.error('Login error:', error);
      const errorMessage = error?.message || 'Invalid email or password';
      setLoginError(errorMessage);
      Alert.alert('Login Failed', errorMessage);
    } finally {
      setLocalLoading(false);
    }
  };

  const handleRegister = () => {
    triggerImpactLight();
    navigation.navigate('Register');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.logoContainer}>
          <Logo size="medium" />
          <Text style={styles.logoSubtitle}>Smart Dining Experience</Text>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.title}>Welcome Back!</Text>
          <Text style={styles.subtitle}>Sign in to your account</Text>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={styles.togglePassword}
              onPress={() => {
                triggerImpactLight();
                setShowPassword(!showPassword);
              }}
            >
              <Text style={styles.togglePasswordText}>
                {showPassword ? 'Hide' : 'Show'}
              </Text>
            </TouchableOpacity>
          </View>

          {loginError ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{loginError}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.loginButton}
            onPress={handleLogin}
            disabled={isLoading || localLoading}
            activeOpacity={0.8}
          >
            {(isLoading || localLoading) ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.loginButtonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.forgotPasswordButton}
            onPress={() => {
              triggerImpactLight();
              navigation.navigate('ForgotPassword');
            }}
            activeOpacity={0.8}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>Or continue with</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.socialButtons}>
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => triggerImpactLight()}
              activeOpacity={0.8}
            >
              <Text style={styles.socialButtonText}>Google</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => triggerImpactLight()}
              activeOpacity={0.8}
            >
              <Text style={styles.socialButtonText}>Facebook</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.signupContainer}>
            <Text style={styles.signupText}>Don't have an account? </Text>
            <TouchableOpacity
              onPress={handleRegister}
              activeOpacity={0.8}
            >
              <Text style={styles.signupLink}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Loading Modal */}
      <Modal
        transparent={true}
        animationType="fade"
        visible={isLoading || localLoading}
        statusBarTranslucent={true}
        hardwareAccelerated={true}
      >
        <TouchableWithoutFeedback onPress={() => {}}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <ActivityIndicator size="large" color="#FF9505" />
              <Text style={styles.modalText}>Signing in...</Text>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  formContainer: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
    position: 'relative',
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    paddingHorizontal: 15,
    fontSize: 16,
    backgroundColor: '#f8f8f8',
  },
  togglePassword: {
    position: 'absolute',
    right: 15,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  togglePasswordText: {
    color: '#FF9505',
    fontSize: 14,
  },
  loginButton: {
    backgroundColor: '#FF9505',
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  forgotPasswordButton: {
    alignSelf: 'flex-end',
    marginBottom: 30,
  },
  forgotPasswordText: {
    color: '#FF9505',
    fontSize: 14,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: '#ddd',
  },
  dividerText: {
    marginHorizontal: 15,
    color: '#666',
    fontSize: 14,
  },
  socialButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  socialButton: {
    flex: 1,
    height: 45,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 5,
  },
  socialButtonText: {
    color: '#333',
    fontSize: 14,
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  signupText: {
    color: '#666',
    fontSize: 14,
  },
  signupLink: {
    color: '#FF9505',
    fontSize: 14,
    fontWeight: 'bold',
  },
  errorContainer: {
    marginBottom: 15,
    padding: 10,
    backgroundColor: '#ffe6e6',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ffcccc',
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 14,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    minWidth: 200,
  },
  modalText: {
    marginTop: 15,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
});

export default LoginScreen;