const express = require('express');
const { body, validationResult } = require('express-validator');
const MenuItem = require('../models/Menu');
const Restaurant = require('../models/Restaurant');
const { authMiddleware, authorize } = require('../middleware/auth');
const { errorHandler } = require('../middleware/errorHandler');
const AdminLog = require('../models/AdminLog');

const router = express.Router();

// @route   GET /api/menu/restaurant/:restaurantId
// @desc    Get menu items for a restaurant
// @access  Public
router.get('/restaurant/:restaurantId', async (req, res) => {
  try {
    const restaurantId = req.params.restaurantId;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Check if restaurant exists
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const filters = { restaurant: restaurantId, isAvailable: true };

    // Apply category filter
    if (req.query.category) {
      filters.category = req.query.category;
    }

    // Apply search filter
    if (req.query.search) {
      filters.$text = { $search: req.query.search };
    }

    // Apply dietary filter
    if (req.query.dietary) {
      const dietary = Array.isArray(req.query.dietary) ? req.query.dietary : [req.query.dietary];
      filters.dietary = { $in: dietary };
    }

    // Get menu items
    const menuItems = await MenuItem.find(filters)
      .sort({ category: 1, name: 1 })
      .skip(skip)
      .limit(limit);

    const total = await MenuItem.countDocuments(filters);

    // Group by category
    const menuByCategory = menuItems.reduce((acc, item) => {
      if (!acc[item.category]) {
        acc[item.category] = [];
      }
      acc[item.category].push(item);
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        restaurant: {
          id: restaurant._id,
          name: restaurant.name,
          category: restaurant.category
        },
        menuByCategory,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: total
        }
      }
    });

  } catch (error) {
    console.error('Get menu items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/menu/categories
// @desc    Get all available menu categories
// @access  Public
router.get('/categories', async (req, res) => {
  try {
    const categories = await MenuItem.distinct('category', { isAvailable: true });
    
    res.json({
      success: true,
      data: {
        categories
      }
    });

  } catch (error) {
    console.error('Get menu categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/menu
// @desc    Create new menu item (restaurant owners)
// @access  Private (Restaurant Owner)
router.post('/', authMiddleware, authorize('restaurant_owner'), [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Menu item name must be between 2 and 100 characters'),
  body('description').trim().isLength({ min: 10, max: 500 }).withMessage('Description must be between 10 and 500 characters'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a positive number'),
  body('category').isIn(['Appetizers', 'Main Course', 'Desserts', 'Beverages', 'Soups', 'Salads', 'Sides', 'Set Meals', 'Kids Menu', 'Specials']).withMessage('Invalid category'),
  body('restaurant').isMongoId().withMessage('Invalid restaurant ID'),
  body('images').isArray().withMessage('Images must be an array'),
  body('preparationTime').isInt({ min: 1, max: 120 }).withMessage('Preparation time must be between 1 and 120 minutes')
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

    const { restaurant: restaurantId } = req.body;

    // Check if restaurant exists and user owns it
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add menu items to this restaurant'
      });
    }

    // Check if restaurant is approved
    if (restaurant.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Restaurant must be approved to add menu items'
      });
    }

    const menuItem = new MenuItem(req.body);
    await menuItem.save();

    // Log menu item creation
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'create',
      resource: 'menu',
      resourceId: menuItem._id,
      details: { 
        name: menuItem.name, 
        restaurant: menuItem.restaurant 
      }
    });
    await adminLog.save();

    res.status(201).json({
      success: true,
      message: 'Menu item created successfully',
      data: {
        menuItem
      }
    });

  } catch (error) {
    console.error('Create menu item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/menu/:id
// @desc    Update menu item (restaurant owners)
// @access  Private (Restaurant Owner)
router.put('/:id', authMiddleware, authorize('restaurant_owner'), async (req, res) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id).populate('restaurant');

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    // Check if user owns the restaurant
    if (menuItem.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this menu item'
      });
    }

    // Check if restaurant is approved
    if (menuItem.restaurant.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Restaurant must be approved to update menu items'
      });
    }

    // Update allowed fields
    const allowedUpdates = [
      'name', 'description', 'price', 'category', 'images', 
      'tags', 'dietary', 'allergens', 'isAvailable', 'isPopular', 
      'isNew', 'isRecommended', 'preparationTime', 'calories', 
      'ingredients', 'customization', 'nutrition'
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
      menuItem[update] = req.body[update];
    });

    await menuItem.save();

    // Log menu item update
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'update',
      resource: 'menu',
      resourceId: menuItem._id,
      details: { updates }
    });
    await adminLog.save();

    res.json({
      success: true,
      message: 'Menu item updated successfully',
      data: {
        menuItem
      }
    });

  } catch (error) {
    console.error('Update menu item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   DELETE /api/menu/:id
// @desc    Delete menu item (restaurant owners)
// @access  Private (Restaurant Owner)
router.delete('/:id', authMiddleware, authorize('restaurant_owner'), async (req, res) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id).populate('restaurant');

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    // Check if user owns the restaurant
    if (menuItem.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this menu item'
      });
    }

    // Check if restaurant is approved
    if (menuItem.restaurant.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Restaurant must be approved to delete menu items'
      });
    }

    await MenuItem.findByIdAndDelete(req.params.id);

    // Log menu item deletion
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'delete',
      resource: 'menu',
      resourceId: menuItem._id,
      details: { 
        name: menuItem.name, 
        restaurant: menuItem.restaurant 
      }
    });
    await adminLog.save();

    res.json({
      success: true,
      message: 'Menu item deleted successfully'
    });

  } catch (error) {
    console.error('Delete menu item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/menu/:id/toggle-availability
// @desc    Toggle menu item availability (restaurant owners)
// @access  Private (Restaurant Owner)
router.put('/:id/toggle-availability', authMiddleware, authorize('restaurant_owner'), async (req, res) => {
  try {
    const menuItem = await MenuItem.findById(req.params.id).populate('restaurant');

    if (!menuItem) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found'
      });
    }

    // Check if user owns the restaurant
    if (menuItem.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this menu item'
      });
    }

    // Check if restaurant is approved
    if (menuItem.restaurant.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Restaurant must be approved to update menu items'
      });
    }

    menuItem.isAvailable = !menuItem.isAvailable;
    await menuItem.save();

    // Log availability toggle
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'update',
      resource: 'menu',
      resourceId: menuItem._id,
      details: { 
        field: 'isAvailable', 
        newValue: menuItem.isAvailable 
      }
    });
    await adminLog.save();

    res.json({
      success: true,
      message: `Menu item ${menuItem.isAvailable ? 'enabled' : 'disabled'} successfully`,
      data: {
        menuItem
      }
    });

  } catch (error) {
    console.error('Toggle menu item availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;