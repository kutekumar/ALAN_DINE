import React, { useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { getProfile } from '../store/slices/authSlice';
import Logo from '../components/Logo';

const SplashScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { isAuthenticated, token } = useSelector((state) => state.auth);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        if (token) {
          await dispatch(getProfile()).unwrap();
          // Navigate to the first screen in the tab navigator
          navigation.reset({
            index: 0,
            routes: [{ name: 'Home' }],
          });
        } else {
          // Navigate to login screen
          navigation.reset({
            index: 0,
            routes: [{ name: 'Login' }],
          });
        }
      } catch (error) {
        // Navigate to login screen on error
        navigation.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      }
    };

    const timer = setTimeout(checkAuth, 1500);
    return () => clearTimeout(timer);
  }, [dispatch, navigation, token]);

  return (
    <View style={styles.container}>
      <Logo size="large" />
      <ActivityIndicator size="large" color="#FF9505" style={styles.spinner} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  spinner: {
    marginTop: 20,
  },
});

export default SplashScreen;