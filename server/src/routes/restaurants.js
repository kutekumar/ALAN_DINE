const express = require('express');
const { body, validationResult } = require('express-validator');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const { authMiddleware, authorize } = require('../middleware/auth');
const { errorHandler } = require('../middleware/errorHandler');
const AdminLog = require('../models/AdminLog');
const QRCode = require('qrcode');

const router = express.Router();

// @route   GET /api/restaurants
// @desc    Get all restaurants with filtering and pagination
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    
    const filters = {};
    const sort = {};

    // Apply filters
    if (req.query.category) {
      filters.category = req.query.category;
    }
    
    if (req.query.search) {
      filters.$text = { $search: req.query.search };
    }
    
    if (req.query.minRating) {
      filters['rating.average'] = { $gte: parseFloat(req.query.minRating) };
    }
    
    if (req.query.services) {
      const services = Array.isArray(req.query.services) ? req.query.services : [req.query.services];
      filters.services = { $all: services };
    }

    // Apply sorting
    if (req.query.sortBy === 'rating') {
      sort['rating.average'] = -1;
    } else if (req.query.sortBy === 'popular') {
      sort['rating.count'] = -1;
    } else if (req.query.sortBy === 'newest') {
      sort.createdAt = -1;
    } else {
      sort.name = 1;
    }

    // Get restaurants
    const restaurants = await Restaurant.find(filters)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('owner', 'firstName lastName email');

    const total = await Restaurant.countDocuments(filters);

    // Get nearby restaurants if coordinates provided
    if (req.query.lat && req.query.lng) {
      const userLocation = {
        type: 'Point',
        coordinates: [parseFloat(req.query.lng), parseFloat(req.query.lat)]
      };
      
      const nearbyRestaurants = await Restaurant.distanceFrom(userLocation);
      const restaurantMap = new Map(restaurants.map(r => [r._id.toString(), r]));
      
      const sortedRestaurants = nearbyRestaurants
        .filter(nearby => restaurantMap.has(nearby._id.toString()))
        .sort((a, b) => a.distance - b.distance)
        .map(nearby => restaurantMap.get(nearby._id.toString()));
      
      res.json({
        success: true,
        data: {
          restaurants: sortedRestaurants,
          pagination: {
            current: page,
            total: Math.ceil(total / limit),
            count: total
          }
        }
      });
    } else {
      res.json({
        success: true,
        data: {
          restaurants,
          pagination: {
            current: page,
            total: Math.ceil(total / limit),
            count: total
          }
        }
      });
    }

  } catch (error) {
    console.error('Get restaurants error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/restaurants/:id
// @desc    Get single restaurant
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id)
      .populate('owner', 'firstName lastName email');

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    res.json({
      success: true,
      data: {
        restaurant
      }
    });

  } catch (error) {
    console.error('Get restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/restaurants
// @desc    Create new restaurant (restaurant owners)
// @access  Private (Restaurant Owner)
router.post('/', authMiddleware, authorize('restaurant_owner'), [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Restaurant name must be between 2 and 100 characters'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be between 10 and 1000 characters'),
  body('category').isIn(['Burmese', 'Chinese', 'Indian', 'Thai', 'Japanese', 'Western', 'Fast Food', 'Cafe', 'Pizza', 'Seafood', 'Vegetarian', 'Other']).withMessage('Invalid category'),
  body('address.street').notEmpty().withMessage('Street address is required'),
  body('address.city').notEmpty().withMessage('City is required'),
  body('address.township').notEmpty().withMessage('Township is required'),
  body('location.coordinates').isArray().withMessage('Coordinates must be an array'),
  body('location.coordinates.0').isFloat().withMessage('Invalid longitude'),
  body('location.coordinates.1').isFloat().withMessage('Invalid latitude'),
  body('contact.phone').matches(/^\+?(\d{1,3})?[-. (]?\d{3}[-. )]?\d{3}[-. ]?\d{4}$/).withMessage('Invalid phone number'),
  body('capacity.dineIn').isInt({ min: 1 }).withMessage('Dine-in capacity must be at least 1'),
  body('paymentMethods').isArray().withMessage('Payment methods must be an array'),
  body('paymentMethods.*').isIn(['cash', 'mpesa', 'kbzpay', 'wavepay', 'card']).withMessage('Invalid payment method')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    // Check if user already has a restaurant
    const existingRestaurant = await Restaurant.findOne({ owner: req.user.id });
    if (existingRestaurant) {
      return res.status(400).json({
        success: false,
        message: 'You already own a restaurant'
      });
    }

    const restaurantData = {
      ...req.body,
      owner: req.user.id,
      status: 'pending'
    };

    const restaurant = new Restaurant(restaurantData);
    await restaurant.save();

    // Log restaurant creation
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'create',
      resource: 'restaurant',
      resourceId: restaurant._id,
      details: { 
        name: restaurant.name, 
        owner: restaurant.owner 
      }
    });
    await adminLog.save();

    res.status(201).json({
      success: true,
      message: 'Restaurant created successfully. Please wait for admin approval.',
      data: {
        restaurant
      }
    });

  } catch (error) {
    console.error('Create restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/restaurants/:id
// @desc    Update restaurant (restaurant owners)
// @access  Private (Restaurant Owner)
router.put('/:id', authMiddleware, authorize('restaurant_owner'), async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    // Check if user owns this restaurant
    if (restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this restaurant'
      });
    }

    // Check if restaurant is approved
    if (restaurant.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Restaurant must be approved to make updates'
      });
    }

    // Update allowed fields
    const allowedUpdates = [
      'name', 'description', 'category', 'address', 'contact', 
      'images', 'operatingHours', 'services', 'capacity', 
      'amenities', 'paymentMethods', 'averageDeliveryTime', 
      'minimumOrder', 'isFeatured'
    ];
    
    const updates = Object.keys(req.body);
    const isValidOperation = updates.every(update => allowedUpdates.includes(update));

    if (!isValidOperation) {
      return res.status(400).json({
        success: false,
        message: 'Invalid updates'
      });
    }

    updates.forEach(update => {
      restaurant[update] = req.body[update];
    });

    await restaurant.save();

    // Log restaurant update
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'update',
      resource: 'restaurant',
      resourceId: restaurant._id,
      details: { updates }
    });
    await adminLog.save();

    res.json({
      success: true,
      message: 'Restaurant updated successfully',
      data: {
        restaurant
      }
    });

  } catch (error) {
    console.error('Update restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/restaurants/:id/orders
// @desc    Get restaurant orders (restaurant owners)
// @access  Private (Restaurant Owner)
router.get('/:id/orders', authMiddleware, authorize('restaurant_owner'), async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    // Check if user owns this restaurant
    if (restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view these orders'
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    
    const filters = { restaurant: req.params.id };
    
    // Apply status filter
    if (req.query.status) {
      filters.status = req.query.status;
    }

    const orders = await Order.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('customer', 'firstName lastName phone');

    const total = await Order.countDocuments(filters);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: total
        }
      }
    });

  } catch (error) {
    console.error('Get restaurant orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/restaurants/:id/stats
// @desc    Get restaurant statistics (restaurant owners)
// @access  Private (Restaurant Owner)
router.get('/:id/stats', authMiddleware, authorize('restaurant_owner'), async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    // Check if user owns this restaurant
    if (restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view these statistics'
      });
    }

    const startDate = req.query.startDate ? new Date(req.query.startDate) : new Date();
    const endDate = req.query.endDate ? new Date(req.query.endDate) : new Date();

    // Get order statistics
    const orderStats = await Order.getRestaurantStats(req.params.id, startDate, endDate);

    // Get today's orders
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayOrders = await Order.find({
      restaurant: req.params.id,
      createdAt: { $gte: today, $lt: tomorrow }
    }).countDocuments();

    // Get pending orders
    const pendingOrders = await Order.find({
      restaurant: req.params.id,
      status: 'pending'
    }).countDocuments();

    res.json({
      success: true,
      data: {
        orderStats: orderStats[0] || {},
        todayOrders,
        pendingOrders
      }
    });

  } catch (error) {
    console.error('Get restaurant stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;