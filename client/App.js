import React, { useEffect } from 'react';
import { Provider as PaperProvider } from 'react-native-paper';
import { Provider } from 'react-redux';
import { store } from './src/store';
import AuthWrapper from './src/components/AuthWrapper';
import { Alert } from 'react-native';

// Global error handler
const ErrorBoundary = ({ children }) => {
  useEffect(() => {
    const handleError = (error, errorInfo) => {
      console.error('Global error:', error, errorInfo);
      Alert.alert(
        'Error',
        'An unexpected error occurred. The app will restart.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Force restart by clearing state
              store.dispatch({ type: 'APP_ERROR_OCCURRED' });
            },
          },
        ]
      );
    };

    // Set up global error handlers
    const originalError = console.error;
    console.error = (...args) => {
      handleError(args[0], args[1]);
      originalError.apply(console, args);
    };

    return () => {
      console.error = originalError;
    };
  }, []);

  return children;
};

export default function App() {
  return (
    <Provider store={store}>
      <PaperProvider>
        <ErrorBoundary>
          <AuthWrapper />
        </ErrorBoundary>
      </PaperProvider>
    </Provider>
  );
}