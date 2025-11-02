# ALAN Restaurant App - Setup Guide

## Prerequisites
- Node.js (v14 or higher)
- npm (v6 or higher)
- MongoDB (local or cloud instance)
- Expo CLI (for mobile development)

## Installation Steps

### 1. Clone and Navigate
```bash
git clone <repository-url>
cd alan-mvp
```

### 2. Install Root Dependencies
```bash
npm install
```

### 3. Install Server Dependencies
```bash
cd server
npm install
```

### 4. Install Client Dependencies
```bash
cd ../client
npm install
```

**Note:** If you encounter React version conflicts during client installation, run:
```bash
npm install --legacy-peer-deps
```

**Note:** If you get Expo SDK compatibility errors, the project has been updated to use SDK 54 to match modern Expo Go apps.

**Note:** If you get React Native version conflicts, the project has been updated to use React Native 0.72.8 which is compatible with Expo Go and React 18.2.0.

**Note:** If you get Redux toolkit errors, the package has been added to dependencies. Run `npm install` again to install it.

**Note:** If you get native module errors (PlatformConstants not found), the React Native version has been downgraded to 0.72.8 for better Expo Go compatibility.

**Note:** If you get localStorage errors, the auth slice has been updated to use AsyncStorage instead of localStorage for React Native compatibility.

### 5. Environment Configuration
Copy the environment template:
```bash
cd ..
cp server/.env.example server/.env
```

Edit `server/.env` and update:
- `MONGODB_URI`: Your MongoDB connection string
- `JWT_SECRET`: A secure secret key
- `SMTP_*` settings for email (optional)

### 6. Initialize Mock Data
```bash
cd server
node src/scripts/initMockData.js
```

### 7. Start the Application

#### Option A: Run Both Server and Client (Recommended)
```bash
cd ..
npm run dev
```

#### Option B: Run Server Only
```bash
cd server
npm run dev
```

#### Option C: Run Client Only
```bash
cd client
npm run dev
```

## Running on Mobile Devices

### iOS - Detailed Instructions for iPhone Testing

#### Prerequisites for iOS Testing
- Mac computer with Xcode installed
- Apple Developer account (free or paid)
- iPhone with iOS 14 or higher
- USB cable for connection
- Expo Go app installed on your iPhone

#### Step-by-Step iOS Setup

##### 1. Install Expo CLI Globally
```bash
npm install -g @expo/cli
```

##### 2. Install Xcode (Mac Only)
If you don't have Xcode:
- Download from Mac App Store
- Install and accept license agreements
- Install command line tools:
  ```bash
  xcode-select --install
  ```

##### 3. Install iOS Simulator (Optional)
For testing on Mac:
```bash
xcode-select --install
```

##### 4. Start the Development Server
```bash
# Start both server and client
npm run dev
```

##### 5. Install Expo Go on Your iPhone
1. Open App Store on your iPhone
2. Search for "Expo Go"
3. Install the app

##### 6. Connect Your iPhone to Mac
1. Use USB cable to connect iPhone to Mac
2. Trust this computer on your iPhone when prompted
3. Ensure iPhone is on the same Wi-Fi network as your Mac

##### 7. Run on iOS Device
```bash
cd client
npx expo start --ios
```

##### 8. Open on iPhone
1. On your iPhone, open Expo Go app
2. Scan the QR code shown in the terminal
3. Alternatively, enter the URL shown in your iPhone's browser

##### 9. Trust the Development Build
1. When you first open the app, you'll see a "Trust" screen
2. Go to Settings → General → VPN & Device Management
3. Trust your developer certificate
4. Go back to the app and tap "Trust"

#### Alternative Method: Expo Developer App

##### 1. Install Expo Developer App
- Download from App Store (search "Expo Developer")
- This gives you more debugging options

##### 2. Build for Development
```bash
cd client
npx expo build:ios
```

##### 3. Install on Device
1. You'll receive an email with a link
2. Open the link on your iPhone
3. Install the development build

#### Testing iOS-Specific Features

##### 1. Liquid Glass Bottom Tabs
- Switch between tabs to see glassmorphism effects
- Verify smooth animations and blur effects

##### 2. Large Header Titles
- Scroll through screens to see header collapse/expand
- Check content scrolling behind transparent headers

##### 3. Haptic Feedback
- Test on physical iPhone (not simulator)
- Tap buttons to feel haptic responses
- Different intensities for different actions

##### 4. Admin Login Test
- Use credentials: `admin@alan.com` / `admin123`
- Verify admin features work on iOS

#### Troubleshooting iOS Issues

##### Connection Problems
1. Ensure iPhone and Mac are on same Wi-Fi
2. Check firewall settings on Mac
3. Try restarting Expo server

##### Trust Issues
1. Go to Settings → General → VPN & Device Management
2. Trust the developer certificate
3. Restart the app

##### Build Issues
1. Clean build cache:
   ```bash
   cd client
   npx expo start --clear
   ```
2. Update Expo CLI:
   ```bash
   npm install -g @expo/cli
   ```

##### Performance Issues
1. Close background apps on iPhone
2. Ensure good Wi-Fi connection
3. Restart both phone and computer

### Android
```bash
cd client
npm run android
```

## Testing the Features

### 1. Admin Login
- Email: `admin@alan.com`
- Password: `admin123`

### 2. Test Mock Data
- Home screen should show 3 restaurants
- Each restaurant has menu items
- All images should load from Unsplash

### 3. Test iOS Features
- Liquid glass bottom tabs
- Large header titles
- Haptic feedback (iOS devices only)

## Troubleshooting

### "concurrently is not recognized"
This means the root dependencies weren't installed properly. Run:
```bash
npm install
```

### MongoDB Connection Issues
- Ensure MongoDB is running
- Check your connection string in `server/.env`
- Verify network connectivity

### Port Already in Use
- Server runs on port 5000
- Client runs on port 3000 (Expo)
- Change ports in respective package.json files if needed

### Missing Dependencies
If you encounter missing package errors, run:
```bash
npm install
cd server && npm install
cd ../client && npm install
```

## Features Implemented

✅ Admin login with default credentials  
✅ Admin password change functionality  
✅ Mock restaurant and menu data with images  
✅ Liquid glass bottom tabs  
✅ Large header titles with transparent navigation  
✅ Haptic feedback integration  

## Project Structure

```
alan-mvp/
├── client/                 # React Native mobile app
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── screens/        # App screens
│   │   ├── store/          # Redux store
│   │   └── hooks/          # Custom hooks
│   └── package.json
├── server/                 # Node.js/Express backend
│   ├── src/
│   │   ├── routes/         # API routes
│   │   ├── models/         # Database models
│   │   ├── middleware/     # Express middleware
│   │   └── scripts/        # Utility scripts
│   └── package.json
└── package.json           # Root package.json
```

## Advanced iOS Testing

### 1. Test on Multiple Devices
- Install on multiple iPhones to test different iOS versions
- Check performance on older devices

### 2. Network Testing
- Test with different network conditions
- Verify offline behavior (if implemented)

### 3. Accessibility Testing
- Test VoiceOver functionality
- Check dynamic type scaling
- Test color contrast

### 4. Production Build (Optional)
For App Store deployment:
```bash
cd client
npx expo build:ios
npx expo upload:ios
```

## Support

If you encounter any issues:
1. Check this setup guide
2. Review the FEATURES.md document
3. Ensure all dependencies are installed
4. Verify environment variables are set correctly
5. For iOS-specific issues, check Apple Developer documentation