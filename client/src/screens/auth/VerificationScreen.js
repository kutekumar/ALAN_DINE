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
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation, useRoute } from '@react-navigation/native';
import { verifyEmail } from '../../store/slices/authSlice';

const VerificationScreen = () => {
  const [code, setCode] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const route = useRoute();
  const { email } = route.params || {};
  const { isLoading } = useSelector((state) => state.auth);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = async () => {
    if (!code) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }

    if (code.length !== 6) {
      Alert.alert('Error', 'Verification code must be 6 digits');
      return;
    }

    try {
      await dispatch(verifyEmail({ email, code })).unwrap();
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    } catch (error) {
      Alert.alert('Verification Failed', error || 'Invalid verification code');
    }
  };

  const handleResendCode = async () => {
    if (countdown > 0) return;

    setResendLoading(true);
    try {
      await dispatch(resendVerificationCode(email)).unwrap();
      setCountdown(60);
      Alert.alert('Success', 'Verification code resent to your email');
    } catch (error) {
      Alert.alert('Error', error || 'Failed to resend verification code');
    } finally {
      setResendLoading(false);
    }
  };

  const handleLogin = () => {
    navigation.navigate('Login');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.logoContainer}>
          <Text style={styles.logo}>ALAN</Text>
          <Text style={styles.logoSubtitle}>Verify Your Email</Text>
        </View>

        <View style={styles.formContainer}>
          <View style={styles.infoContainer}>
            <Text style={styles.infoTitle}>Check Your Email</Text>
            <Text style={styles.infoText}>
              We've sent a 6-digit verification code to{' '}
              <Text style={styles.emailText}>{email}</Text>
            </Text>
            <Text style={styles.infoText}>
              Please enter the code below to verify your account.
            </Text>
          </View>

          <View style={styles.codeInputContainer}>
            {[1, 2, 3, 4, 5, 6].map((index) => (
              <TextInput
                key={index}
                style={styles.codeInput}
                value={code[index - 1] || ''}
                onChangeText={(text) => {
                  if (text.length <= 1) {
                    const newCode = code.split('');
                    newCode[index - 1] = text;
                    setCode(newCode.join(''));
                    
                    if (text && index < 6) {
                      // Focus next input
                      refs[index]?.focus();
                    }
                  }
                }}
                onKeyPress={(e) => {
                  if (e.nativeEvent.key === 'Backspace' && !code[index - 1] && index > 1) {
                    // Focus previous input
                    refs[index - 2]?.focus();
                  }
                }}
                keyboardType="numeric"
                maxLength={1}
                ref={(ref) => (refs[index] = ref)}
              />
            ))}
          </View>

          <TouchableOpacity style={styles.verifyButton} onPress={handleVerify} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.verifyButtonText}>Verify Account</Text>
            )}
          </TouchableOpacity>

          <View style={styles.resendContainer}>
            <Text style={styles.resendText}>
              Didn't receive the code?{' '}
              <TouchableOpacity 
                onPress={handleResendCode} 
                disabled={resendLoading || countdown > 0}
              >
                <Text style={[
                  styles.resendLink,
                  (resendLoading || countdown > 0) && styles.resendLinkDisabled
                ]}>
                  {resendLoading ? 'Sending...' : countdown > 0 ? `Resend (${countdown}s)` : 'Resend Code'}
                </Text>
              </TouchableOpacity>
            </Text>
          </View>

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>Didn't receive the email?</Text>
            <View style={styles.divider} />
          </View>

          <View style={styles.helpContainer}>
            <TouchableOpacity style={styles.helpButton} onPress={() => navigation.navigate('Support')}>
              <Text style={styles.helpButtonText}>Contact Support</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.helpButton} onPress={handleLogin}>
              <Text style={styles.helpButtonText}>Try Different Email</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// Create refs array for code inputs
const refs = Array(7).fill(null);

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
  logo: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FF9505',
    marginBottom: 8,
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
  infoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  infoTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  infoText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 10,
  },
  emailText: {
    color: '#FF9505',
    fontWeight: 'bold',
  },
  codeInputContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  codeInput: {
    width: 50,
    height: 60,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: 'bold',
    backgroundColor: '#f8f8f8',
  },
  verifyButton: {
    backgroundColor: '#FF9505',
    height: 50,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  resendContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  resendText: {
    color: '#666',
    fontSize: 14,
  },
  resendLink: {
    color: '#FF9505',
    fontWeight: 'bold',
  },
  resendLinkDisabled: {
    color: '#999',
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
  helpContainer: {
    flexDirection: 'column',
    gap: 10,
  },
  helpButton: {
    backgroundColor: '#f0f0f0',
    height: 45,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  helpButtonText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default VerificationScreen;