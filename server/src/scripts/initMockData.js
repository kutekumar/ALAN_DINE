const mongoose = require('mongoose');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const MenuItem = require('../models/Menu');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const initMockData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/alan-platform');
    console.log('MongoDB connected successfully');

    // Check if mock data already exists
    const existingRestaurants = await Restaurant.countDocuments();
    if (existingRestaurants > 0) {
      console.log('Mock data already exists');
      return;
    }

    // Create a test restaurant owner
    const owner = new User({
      firstName: 'Restaurant',
      lastName: 'Owner',
      email: 'owner@alan.com',
      phone: '+1234567891',
      password: 'owner123',
      role: 'restaurant_owner',
      isVerified: true,
      isActive: true
    });
    await owner.save();
    console.log('Restaurant owner created');

    // Mock restaurants data
    const restaurants = [
      {
        name: 'Golden Myanmar Restaurant',
        description: 'Authentic Burmese cuisine with a modern twist. Experience the rich flavors of Myanmar in a contemporary setting.',
        category: 'Burmese',
        address: {
          street: '123 Bogyoke Aung San Road',
          city: 'Yangon',
          township: 'Bahan',
          state: 'Yangon Region',
          postalCode: '11111',
          country: 'Myanmar'
        },
        location: {
          type: 'Point',
          coordinates: [96.1503, 16.8053]
        },
        contact: {
          phone: '+959123456789',
          email: 'info@goldenmyanmar.com',
          website: 'https://goldenmyanmar.com'
        },
        images: {
          coverImage: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&h=400&fit=crop',
          gallery: [
            'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop',
            'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop',
            'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop'
          ]
        },
        operatingHours: {
          monday: { open: '09:00', close: '22:00', isOpen: true },
          tuesday: { open: '09:00', close: '22:00', isOpen: true },
          wednesday: { open: '09:00', close: '22:00', isOpen: true },
          thursday: { open: '09:00', close: '22:00', isOpen: true },
          friday: { open: '09:00', close: '22:00', isOpen: true },
          saturday: { open: '09:00', close: '23:00', isOpen: true },
          sunday: { open: '09:00', close: '23:00', isOpen: true }
        },
        services: {
          dineIn: true,
          takeaway: true,
          delivery: true
        },
        capacity: {
          dineIn: 80,
          takeaway: 20
        },
        rating: {
          average: 4.5,
          count: 156
        },
        status: 'approved',
        owner: owner._id,
        amenities: ['WiFi', 'Parking', 'Air Conditioning', 'Family Friendly', 'Vegetarian Options'],
        paymentMethods: ['cash', 'mpesa', 'kbzpay', 'wavepay'],
        isActive: true,
        isFeatured: true,
        averageDeliveryTime: 25,
        minimumOrder: 5000
      },
      {
        name: 'Dragon Palace Chinese',
        description: 'Traditional Chinese cuisine with a modern dining experience. From dim sum to Peking duck, we offer authentic flavors.',
        category: 'Chinese',
        address: {
          street: '456 Pyay Road',
          city: 'Yangon',
          township: 'Lanmadaw',
          state: 'Yangon Region',
          postalCode: '11222',
          country: 'Myanmar'
        },
        location: {
          type: 'Point',
          coordinates: [96.1428, 16.8664]
        },
        contact: {
          phone: '+959987654321',
          email: 'info@dragonpalace.com',
          website: 'https://dragonpalace.com'
        },
        images: {
          coverImage: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&h=400&fit=crop',
          gallery: [
            'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop',
            'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop',
            'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop'
          ]
        },
        operatingHours: {
          monday: { open: '11:00', close: '23:00', isOpen: true },
          tuesday: { open: '11:00', close: '23:00', isOpen: true },
          wednesday: { open: '11:00', close: '23:00', isOpen: true },
          thursday: { open: '11:00', close: '23:00', isOpen: true },
          friday: { open: '11:00', close: '23:00', isOpen: true },
          saturday: { open: '11:00', close: '23:00', isOpen: true },
          sunday: { open: '11:00', close: '23:00', isOpen: true }
        },
        services: {
          dineIn: true,
          takeaway: true,
          delivery: true
        },
        capacity: {
          dineIn: 120,
          takeaway: 30
        },
        rating: {
          average: 4.3,
          count: 89
        },
        status: 'approved',
        owner: owner._id,
        amenities: ['WiFi', 'Parking', 'Air Conditioning', 'Family Friendly'],
        paymentMethods: ['cash', 'mpesa', 'kbzpay', 'wavepay', 'card'],
        isActive: true,
        isFeatured: false,
        averageDeliveryTime: 30,
        minimumOrder: 10000
      },
      {
        name: 'Spice Garden Indian',
        description: 'Authentic Indian cuisine from the streets of Mumbai to the royal kitchens of Rajasthan. A culinary journey through India.',
        category: 'Indian',
        address: {
          street: '789 Anawrahta Road',
          city: 'Yangon',
          township: 'Pazundaung',
          state: 'Yangon Region',
          postalCode: '11333',
          country: 'Myanmar'
        },
        location: {
          type: 'Point',
          coordinates: [96.1389, 16.8667]
        },
        contact: {
          phone: '+959555544433',
          email: 'info@spicegarden.com',
          website: 'https://spicegarden.com'
        },
        images: {
          coverImage: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=800&h=400&fit=crop',
          gallery: [
            'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop',
            'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop',
            'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400&h=300&fit=crop'
          ]
        },
        operatingHours: {
          monday: { open: '12:00', close: '22:00', isOpen: true },
          tuesday: { open: '12:00', close: '22:00', isOpen: true },
          wednesday: { open: '12:00', close: '22:00', isOpen: true },
          thursday: { open: '12:00', close: '22:00', isOpen: true },
          friday: { open: '12:00', close: '22:00', isOpen: true },
          saturday: { open: '12:00', close: '22:00', isOpen: true },
          sunday: { open: '12:00', close: '22:00', isOpen: true }
        },
        services: {
          dineIn: true,
          takeaway: true,
          delivery: true
        },
        capacity: {
          dineIn: 60,
          takeaway: 15
        },
        rating: {
          average: 4.7,
          count: 203
        },
        status: 'approved',
        owner: owner._id,
        amenities: ['WiFi', 'Air Conditioning', 'Vegetarian Options', 'Halal'],
        paymentMethods: ['cash', 'mpesa', 'kbzpay', 'wavepay'],
        isActive: true,
        isFeatured: true,
        averageDeliveryTime: 35,
        minimumOrder: 8000
      }
    ];

    // Create restaurants
    const createdRestaurants = await Restaurant.insertMany(restaurants);
    console.log(`${createdRestaurants.length} restaurants created`);

    // Mock menu items data
    const menuItems = [
      // Golden Myanmar Restaurant Menu
      {
        name: 'Mohinga',
        description: 'Myanmar\'s national dish - rice noodle fish soup with lemongrass, ginger, and banana stem',
        price: 3500,
        currency: 'MMK',
        category: 'Main Course',
        restaurant: createdRestaurants[0]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['traditional', 'spicy', 'comfort food'],
        dietary: ['Gluten-Free'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: true,
        preparationTime: 20,
        calories: 320,
        ingredients: [
          { name: 'Rice Noodles', quantity: '200g' },
          { name: 'Fish', quantity: '150g' },
          { name: 'Lemongrass', quantity: '2 stalks' },
          { name: 'Ginger', quantity: '20g' }
        ],
        nutrition: {
          calories: 320,
          protein: 18,
          carbohydrates: 45,
          fat: 8,
          fiber: 3,
          sugar: 2
        }
      },
      {
        name: 'Shan Noodles',
        description: 'Rice noodles with chicken curry, tomato sauce, and peanuts',
        price: 4500,
        currency: 'MMK',
        category: 'Main Course',
        restaurant: createdRestaurants[0]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['traditional', 'spicy', 'noodles'],
        dietary: ['Gluten-Free'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: false,
        preparationTime: 25,
        calories: 420,
        ingredients: [
          { name: 'Rice Noodles', quantity: '250g' },
          { name: 'Chicken', quantity: '200g' },
          { name: 'Curry Paste', quantity: '50g' },
          { name: 'Tomato', quantity: '100g' }
        ],
        nutrition: {
          calories: 420,
          protein: 25,
          carbohydrates: 52,
          fat: 12,
          fiber: 4,
          sugar: 8
        }
      },
      {
        name: 'Tea Leaf Salad',
        description: 'Fermented tea leaves with roasted peanuts, sesame seeds, and dried shrimp',
        price: 2500,
        currency: 'MMK',
        category: 'Appetizers',
        restaurant: createdRestaurants[0]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['traditional', 'salad', 'fermented'],
        dietary: ['Vegetarian'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: true,
        preparationTime: 10,
        calories: 180,
        ingredients: [
          { name: 'Tea Leaves', quantity: '100g' },
          { name: 'Peanuts', quantity: '50g' },
          { name: 'Sesame Seeds', quantity: '20g' },
          { name: 'Dried Shrimp', quantity: '30g' }
        ],
        nutrition: {
          calories: 180,
          protein: 8,
          carbohydrates: 15,
          fat: 12,
          fiber: 5,
          sugar: 3
        }
      },
      // Dragon Palace Chinese Menu
      {
        name: 'Dim Sum Platter',
        description: 'Assorted steamed dumplings including har gow, siu mai, and char siu bao',
        price: 8500,
        currency: 'MMK',
        category: 'Appetizers',
        restaurant: createdRestaurants[1]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['dim sum', 'steamed', 'assorted'],
        dietary: ['Gluten-Free'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: true,
        preparationTime: 30,
        calories: 380,
        ingredients: [
          { name: 'Dumpling Wrappers', quantity: '200g' },
          { name: 'Shrimp', quantity: '150g' },
          { name: 'Pork', quantity: '100g' },
          { name: 'Vegetables', quantity: '100g' }
        ],
        nutrition: {
          calories: 380,
          protein: 22,
          carbohydrates: 45,
          fat: 12,
          fiber: 3,
          sugar: 5
        }
      },
      {
        name: 'Kung Pao Chicken',
        description: 'Stir-fried chicken with peanuts, vegetables, and spicy chili sauce',
        price: 7500,
        currency: 'MMK',
        category: 'Main Course',
        restaurant: createdRestaurants[1]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['spicy', 'stir-fry', 'chicken'],
        dietary: ['Gluten-Free'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: false,
        preparationTime: 20,
        calories: 450,
        ingredients: [
          { name: 'Chicken Breast', quantity: '250g' },
          { name: 'Peanuts', quantity: '50g' },
          { name: 'Bell Peppers', quantity: '100g' },
          { name: 'Chili Sauce', quantity: '30g' }
        ],
        nutrition: {
          calories: 450,
          protein: 35,
          carbohydrates: 25,
          fat: 25,
          fiber: 4,
          sugar: 8
        }
      },
      {
        name: 'Fried Rice',
        description: 'Wok-fried rice with eggs, vegetables, and your choice of protein',
        price: 5500,
        currency: 'MMK',
        category: 'Main Course',
        restaurant: createdRestaurants[1]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['fried rice', 'wok-fried', 'classic'],
        dietary: ['Gluten-Free'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: true,
        preparationTime: 15,
        calories: 520,
        ingredients: [
          { name: 'Jasmine Rice', quantity: '300g' },
          { name: 'Eggs', quantity: '2' },
          { name: 'Mixed Vegetables', quantity: '150g' },
          { name: 'Soy Sauce', quantity: '20ml' }
        ],
        nutrition: {
          calories: 520,
          protein: 15,
          carbohydrates: 85,
          fat: 15,
          fiber: 3,
          sugar: 5
        }
      },
      // Spice Garden Indian Menu
      {
        name: 'Butter Chicken',
        description: 'Tender chicken in a creamy tomato-based curry with butter and spices',
        price: 9500,
        currency: 'MMK',
        category: 'Main Course',
        restaurant: createdRestaurants[2]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['curry', 'creamy', 'chicken'],
        dietary: ['Gluten-Free'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: true,
        preparationTime: 35,
        calories: 480,
        ingredients: [
          { name: 'Chicken', quantity: '300g' },
          { name: 'Tomato Puree', quantity: '200ml' },
          { name: 'Cream', quantity: '100ml' },
          { name: 'Butter', quantity: '50g' }
        ],
        nutrition: {
          calories: 480,
          protein: 32,
          carbohydrates: 25,
          fat: 30,
          fiber: 2,
          sugar: 12
        }
      },
      {
        name: 'Vegetable Biryani',
        description: 'Fragrant basmati rice with mixed vegetables and aromatic spices',
        price: 6500,
        currency: 'MMK',
        category: 'Main Course',
        restaurant: createdRestaurants[2]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['rice', 'vegetarian', 'aromatic'],
        dietary: ['Vegetarian', 'Gluten-Free'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: false,
        preparationTime: 40,
        calories: 420,
        ingredients: [
          { name: 'Basmati Rice', quantity: '250g' },
          { name: 'Mixed Vegetables', quantity: '200g' },
          { name: 'Yogurt', quantity: '100ml' },
          { name: 'Biryani Masala', quantity: '30g' }
        ],
        nutrition: {
          calories: 420,
          protein: 12,
          carbohydrates: 75,
          fat: 8,
          fiber: 6,
          sugar: 10
        }
      },
      {
        name: 'Garlic Naan',
        description: 'Freshly baked bread brushed with garlic butter and herbs',
        price: 1500,
        currency: 'MMK',
        category: 'Sides',
        restaurant: createdRestaurants[2]._id,
        images: ['https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400&h=300&fit=crop'],
        tags: ['bread', 'garlic', 'fresh'],
        dietary: ['Vegetarian'],
        isAvailable: true,
        isPopular: true,
        isNew: false,
        isRecommended: true,
        preparationTime: 10,
        calories: 280,
        ingredients: [
          { name: 'Flour', quantity: '200g' },
          { name: 'Yogurt', quantity: '50ml' },
          { name: 'Garlic', quantity: '20g' },
          { name: 'Butter', quantity: '30g' }
        ],
        nutrition: {
          calories: 280,
          protein: 8,
          carbohydrates: 45,
          fat: 8,
          fiber: 2,
          sugar: 3
        }
      }
    ];

    // Create menu items
    await MenuItem.insertMany(menuItems);
    console.log(`${menuItems.length} menu items created`);

    console.log('Mock data initialization completed successfully');

  } catch (error) {
    console.error('Error initializing mock data:', error);
  } finally {
    await mongoose.disconnect();
    console.log('MongoDB disconnected');
  }
};

// Run the script
if (require.main === module) {
  initMockData();
}

module.exports = initMockData;