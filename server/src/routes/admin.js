const express = require('express');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const AdminLog = require('../models/AdminLog');
const { authMiddleware, authorize } = require('../middleware/auth');
const { errorHandler } = require('../middleware/errorHandler');

const router = express.Router();

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin)
router.get('/dashboard', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const last7Days = new Date(today);
    last7Days.setDate(last7Days.getDate() - 7);

    // Get user statistics
    const totalUsers = await User.countDocuments();
    const newUsersToday = await User.countDocuments({ createdAt: { $gte: today } });
    const newUsersThisWeek = await User.countDocuments({ createdAt: { $gte: last7Days } });

    // Get restaurant statistics
    const totalRestaurants = await Restaurant.countDocuments();
    const pendingRestaurants = await Restaurant.countDocuments({ status: 'pending' });
    const approvedRestaurants = await Restaurant.countDocuments({ status: 'approved' });

    // Get order statistics
    const totalOrders = await Order.countDocuments();
    const ordersToday = await Order.countDocuments({ createdAt: { $gte: today } });
    const ordersThisWeek = await Order.countDocuments({ createdAt: { $gte: last7Days } });
    const completedOrders = await Order.countDocuments({ status: 'completed' });
    const pendingOrders = await Order.countDocuments({ status: 'pending' });

    // Get payment statistics
    const totalRevenue = await Payment.aggregate([
      { $match: { status: 'success', createdAt: { $gte: last7Days } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalRefunds = await Payment.aggregate([
      { $match: { status: 'refunded', createdAt: { $gte: last7Days } } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // Get recent activities
    const recentOrders = await Order.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('customer', 'firstName lastName')
      .populate('restaurant', 'name');

    const recentPayments = await Payment.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('customer', 'firstName lastName')
      .populate('restaurant', 'name');

    const recentUsers = await User.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .select('firstName lastName email role createdAt');

    res.json({
      success: true,
      data: {
        statistics: {
          users: {
            total: totalUsers,
            newToday: newUsersToday,
            newThisWeek: newUsersThisWeek
          },
          restaurants: {
            total: totalRestaurants,
            pending: pendingRestaurants,
            approved: approvedRestaurants
          },
          orders: {
            total: totalOrders,
            today: ordersToday,
            thisWeek: ordersThisWeek,
            completed: completedOrders,
            pending: pendingOrders
          },
          payments: {
            revenue: totalRevenue[0]?.total || 0,
            refunds: totalRefunds[0]?.total || 0,
            netRevenue: (totalRevenue[0]?.total || 0) - (totalRefunds[0]?.total || 0)
          }
        },
        recent: {
          orders: recentOrders,
          payments: recentPayments,
          users: recentUsers
        }
      }
    });

  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/admin/users
// @desc    Get all users with pagination
// @access  Private (Admin)
router.get('/users', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const role = req.query.role;
    const status = req.query.status;

    const filters = {};
    if (role) filters.role = role;
    if (status) filters.isActive = status === 'active';

    const users = await User.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-password');

    const total = await User.countDocuments(filters);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: total
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/admin/users/:id/status
// @desc    Update user status
// @access  Private (Admin)
router.put('/users/:id/status', authMiddleware, authorize('admin'), [
  body('isActive').isBoolean().withMessage('isActive must be a boolean')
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

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const { isActive } = req.body;
    const previousStatus = user.isActive;

    user.isActive = isActive;
    await user.save();

    // Log status change
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'update',
      resource: 'user',
      resourceId: user._id,
      details: {
        field: 'isActive',
        previousValue: previousStatus,
        newValue: isActive
      }
    });
    await adminLog.save();

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'disabled'} successfully`,
      data: {
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          isActive: user.isActive
        }
      }
    });

  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/admin/restaurants
// @desc    Get all restaurants with pagination
// @access  Private (Admin)
router.get('/restaurants', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status;

    const filters = {};
    if (status) filters.status = status;

    const restaurants = await Restaurant.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', 'firstName lastName email');

    const total = await Restaurant.countDocuments(filters);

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

  } catch (error) {
    console.error('Get restaurants error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/admin/restaurants/:id/approve
// @desc    Approve restaurant
// @access  Private (Admin)
router.put('/restaurants/:id/approve', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id).populate('owner');
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const previousStatus = restaurant.status;

    restaurant.status = 'approved';
    restaurant.isActive = true;
    await restaurant.save();

    // Log approval
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'approve',
      resource: 'restaurant',
      resourceId: restaurant._id,
      details: {
        previousValue: previousStatus,
        newValue: restaurant.status
      }
    });
    await adminLog.save();

    // Send approval email to restaurant owner
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    const mailOptions = {
      from: process.env.SMTP_USER,
      to: restaurant.owner.email,
      subject: 'Your Restaurant Has Been Approved - ALAN',
      html: `
        <h2>Congratulations!</h2>
        <p>Your restaurant "${restaurant.name}" has been approved and is now live on ALAN.</p>
        <p>You can now start accepting orders from customers.</p>
        <p>Thank you for choosing ALAN!</p>
      `
    };

    await transporter.sendMail(mailOptions);

    res.json({
      success: true,
      message: 'Restaurant approved successfully',
      data: {
        restaurant: {
          id: restaurant._id,
          name: restaurant.name,
          status: restaurant.status
        }
      }
    });

  } catch (error) {
    console.error('Approve restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/admin/restaurants/:id/reject
// @desc    Reject restaurant
// @access  Private (Admin)
router.put('/restaurants/:id/reject', authMiddleware, authorize('admin'), [
  body('reason').notEmpty().withMessage('Rejection reason is required')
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

    const restaurant = await Restaurant.findById(req.params.id).populate('owner');
    if (!restaurant) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    const { reason } = req.body;
    const previousStatus = restaurant.status;

    restaurant.status = 'rejected';
    await restaurant.save();

    // Log rejection
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'reject',
      resource: 'restaurant',
      resourceId: restaurant._id,
      details: {
        previousValue: previousStatus,
        newValue: restaurant.status,
        reason
      }
    });
    await adminLog.save();

    // Send rejection email to restaurant owner
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });

    const mailOptions = {
      from: process.env.SMTP_USER,
      to: restaurant.owner.email,
      subject: 'Your Restaurant Application - ALAN',
      html: `
        <h2>Restaurant Application Update</h2>
        <p>Thank you for your interest in joining ALAN.</p>
        <p>Unfortunately, your restaurant application for "${restaurant.name}" has been rejected.</p>
        <p><strong>Reason:</strong> ${reason}</p>
        <p>You can reapply after addressing the mentioned issues.</p>
      `
    };

    await transporter.sendMail(mailOptions);

    res.json({
      success: true,
      message: 'Restaurant rejected successfully',
      data: {
        restaurant: {
          id: restaurant._id,
          name: restaurant.name,
          status: restaurant.status
        }
      }
    });

  } catch (error) {
    console.error('Reject restaurant error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/admin/orders
// @desc    Get all orders with pagination
// @access  Private (Admin)
router.get('/orders', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status;
    const restaurantId = req.query.restaurant;

    const filters = {};
    if (status) filters.status = status;
    if (restaurantId) filters.restaurant = restaurantId;

    const orders = await Order.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('customer', 'firstName lastName phone')
      .populate('restaurant', 'name');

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
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/admin/payments
// @desc    Get all payments with pagination
// @access  Private (Admin)
router.get('/payments', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const status = req.query.status;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    const filters = {};
    if (status) filters.status = status;
    if (startDate && endDate) {
      filters.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const payments = await Payment.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('customer', 'firstName lastName')
      .populate('restaurant', 'name');

    const total = await Payment.countDocuments(filters);

    // Get payment statistics
    const stats = await Payment.getPaymentStats(
      startDate ? new Date(startDate) : new Date('2023-01-01'),
      endDate ? new Date(endDate) : new Date()
    );

    res.json({
      success: true,
      data: {
        payments,
        statistics: stats[0] || {},
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: total
        }
      }
    });

  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/admin/reviews
// @desc    Get all reviews with pagination
// @access  Private (Admin)
router.get('/reviews', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;
    const restaurantId = req.query.restaurant;

    const filters = {};
    if (restaurantId) filters.restaurant = restaurantId;

    const reviews = await Review.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('customer', 'firstName lastName')
      .populate('restaurant', 'name');

    const total = await Review.countDocuments(filters);

    res.json({
      success: true,
      data: {
        reviews,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: total
        }
      }
    });

  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/admin/logs
// @desc    Get admin activity logs
// @access  Private (Admin)
router.get('/logs', authMiddleware, authorize('admin'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    const adminId = req.query.admin;
    const action = req.query.action;
    const resource = req.query.resource;
    const startDate = req.query.startDate;
    const endDate = req.query.endDate;

    const filters = {};
    if (adminId) filters.admin = adminId;
    if (action) filters.action = action;
    if (resource) filters.resource = resource;
    if (startDate && endDate) {
      filters.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }

    const logs = await AdminLog.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('admin', 'firstName lastName role');

    const total = await AdminLog.countDocuments(filters);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          current: page,
          total: Math.ceil(total / limit),
          count: total
        }
      }
    });

  } catch (error) {
    console.error('Get admin logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;