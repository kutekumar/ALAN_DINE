import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

const Logo = ({ style, size = 'medium' }) => {
  const getSize = () => {
    switch (size) {
      case 'small':
        return { width: 60, height: 60 };
      case 'medium':
        return { width: 100, height: 100 };
      case 'large':
        return { width: 150, height: 150 };
      default:
        return { width: 100, height: 100 };
    }
  };

  const logoSize = getSize();

  // Use a simple but effective styled logo
  return (
    <View style={[styles.container, logoSize, style]}>
      <View style={styles.logoContainer}>
        <Text style={styles.logoText}>ALAN</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 10,
  },
  logoContainer: {
    backgroundColor: '#FF9505',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FF9505',
    width: '100%',
    height: '100%',
  },
  logoText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
});

export default Logo;