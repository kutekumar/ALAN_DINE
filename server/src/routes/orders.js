const express = require('express');
const { body, validationResult } = require('express-validator');
const Order = require('../models/Order');
const MenuItem = require('../models/Menu');
const Restaurant = require('../models/Restaurant');
const Payment = require('../models/Payment');
const User = require('../models/User');
const { authMiddleware, authorize } = require('../middleware/auth');
const { errorHandler } = require('../middleware/errorHandler');
const AdminLog = require('../models/AdminLog');
const QRCode = require('qrcode');

const router = express.Router();

// @route   POST /api/orders
// @desc    Create new order
// @access  Private (Customer)
router.post('/', authMiddleware, authorize('customer'), [
  body('restaurant').isMongoId().withMessage('Invalid restaurant ID'),
  body('items').isArray().withMessage('Items must be an array'),
  body('items.*.menuItem').isMongoId().withMessage('Invalid menu item ID'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('type').isIn(['dine-in', 'takeaway', 'delivery']).withMessage('Invalid order type'),
  body('scheduledTime').isISO8601().withMessage('Invalid scheduled time'),
  body('paymentMethod').isIn(['cash', 'mpesa', 'kbzpay', 'wavepay', 'card']).withMessage('Invalid payment method')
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

    const { restaurant, items, type, scheduledTime, paymentMethod, tableNumber, deliveryAddress, specialInstructions } = req.body;

    // Check if restaurant exists and is approved
    const restaurantDoc = await Restaurant.findById(restaurant);
    if (!restaurantDoc) {
      return res.status(404).json({
        success: false,
        message: 'Restaurant not found'
      });
    }

    if (restaurantDoc.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Restaurant is not available for orders'
      });
    }

    // Check if restaurant supports the selected service type
    if (!restaurantDoc.services[type]) {
      return res.status(400).json({
        success: false,
        message: `Restaurant does not support ${type} service`
      });
    }

    // Validate menu items and calculate totals
    let subtotal = 0;
    const validItems = [];

    for (const item of items) {
      const menuItem = await MenuItem.findById(item.menuItem);
      if (!menuItem) {
        return res.status(404).json({
          success: false,
          message: `Menu item ${item.menuItem} not found`
        });
      }

      if (!menuItem.isAvailable) {
        return res.status(400).json({
          success: false,
          message: `Menu item ${menuItem.name} is currently unavailable`
        });
      }

      const itemTotal = menuItem.price * item.quantity;
      subtotal += itemTotal;

      validItems.push({
        menuItem: menuItem._id,
        name: menuItem.name,
        price: menuItem.price,
        quantity: item.quantity,
        notes: item.notes || '',
        customization: item.customization || []
      });
    }

    // Calculate fees
    const tax = subtotal * 0.05; // 5% tax
    const deliveryFee = type === 'delivery' ? restaurantDoc.averageDeliveryTime > 45 ? 2000 : 1500 : 0;
    const serviceFee = subtotal * 0.02; // 2% service fee
    const total = subtotal + tax + deliveryFee + serviceFee;

    // Check minimum order requirement
    if (subtotal < restaurantDoc.minimumOrder) {
      return res.status(400).json({
        success: false,
        message: `Minimum order amount is ${restaurantDoc.minimumOrder} MMK`
      });
    }

    // Create order
    const order = new Order({
      customer: req.user.id,
      restaurant,
      items: validItems,
      subtotal,
      tax,
      deliveryFee,
      serviceFee,
      total,
      currency: 'MMK',
      type,
      scheduledTime: new Date(scheduledTime),
      tableNumber: type === 'dine-in' ? tableNumber : null,
      deliveryAddress: type === 'delivery' ? deliveryAddress : null,
      specialInstructions,
      estimatedPreparationTime: restaurantDoc.averageDeliveryTime,
      paymentMethod
    });

    await order.save();

    // Create payment record
    const payment = new Payment({
      order: order._id,
      customer: req.user.id,
      restaurant: restaurant._id,
      amount: total,
      currency: 'MMK',
      paymentMethod,
      provider: paymentMethod, // For now, using payment method as provider
      transactionId: `TXN${Date.now()}${Math.floor(Math.random() * 10000)}`
    });

    await payment.save();

    // Generate QR code
    const qrData = {
      orderId: order.orderNumber,
      restaurant: restaurantDoc.name,
      customer: req.user.fullName,
      total: total,
      scheduledTime: order.scheduledTime,
      type: order.type
    };

    const qrCode = await QRCode.toDataURL(JSON.stringify(qrData));
    order.qrCode = qrCode;
    order.qrCodeExpiry = new Date(Date.now() + parseInt(process.env.QR_CODE_EXPIRY_MINUTES) * 60000);
    await order.save();

    // Log order creation
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'create',
      resource: 'order',
      resourceId: order._id,
      details: { 
        orderNumber: order.orderNumber,
        restaurant: restaurant,
        total: total,
        type: type
      }
    });
    await adminLog.save();

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        order: {
          id: order._id,
          orderNumber: order.orderNumber,
          restaurant: {
            id: restaurantDoc._id,
            name: restaurantDoc.name,
            images: restaurantDoc.images
          },
          items: validItems,
          subtotal,
          tax,
          deliveryFee,
          serviceFee,
          total,
          type,
          scheduledTime: order.scheduledTime,
          paymentMethod,
          qrCode,
          qrCodeExpiry: order.qrCodeExpiry
        }
      }
    });

  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/orders
// @desc    Get user orders
// @access  Private (Customer)
router.get('/', authMiddleware, authorize('customer'), async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const status = req.query.status;

    const filters = { customer: req.user.id };
    if (status) {
      filters.status = status;
    }

    const orders = await Order.find(filters)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('restaurant', 'name images coverImage');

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

// @route   GET /api/orders/:id
// @desc    Get single order
// @access  Private (Customer & Restaurant Owner)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('restaurant', 'name images address contact')
      .populate('customer', 'firstName lastName phone');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user is authorized to view this order
    if (req.user.role === 'customer' && order.customer._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order'
      });
    }

    if (req.user.role === 'restaurant_owner' && order.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order'
      });
    }

    res.json({
      success: true,
      data: {
        order
      }
    });

  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   PUT /api/orders/:id/status
// @desc    Update order status (restaurant owners)
// @access  Private (Restaurant Owner)
router.put('/:id/status', authMiddleware, authorize('restaurant_owner'), [
  body('status').isIn(['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled']).withMessage('Invalid status')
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

    const order = await Order.findById(req.params.id).populate('restaurant');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns the restaurant
    if (order.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this order'
      });
    }

    const { status } = req.body;
    const previousStatus = order.status;

    try {
      await order.updateStatus(status);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    // Log status change
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'update',
      resource: 'order',
      resourceId: order._id,
      details: { 
        field: 'status',
        previousValue: previousStatus,
        newValue: status
      }
    });
    await adminLog.save();

    res.json({
      success: true,
      message: 'Order status updated successfully',
      data: {
        order
      }
    });

  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/orders/:id/cancel
// @desc    Cancel order
// @access  Private (Customer & Restaurant Owner)
router.post('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('restaurant');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const { reason } = req.body;

    // Check if user is authorized to cancel this order
    if (req.user.role === 'customer' && order.customer.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this order'
      });
    }

    if (req.user.role === 'restaurant_owner' && order.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this order'
      });
    }

    // Check if order can be cancelled
    if (!order.canBeCancelled) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled at this stage'
      });
    }

    // Update order status
    order.status = 'cancelled';
    order.cancellationReason = reason || '';
    order.cancelledBy = req.user.role;
    await order.save();

    // Log cancellation
    const adminLog = new AdminLog({
      admin: req.user._id,
      action: 'update',
      resource: 'order',
      resourceId: order._id,
      details: { 
        field: 'status',
        newValue: 'cancelled',
        reason: reason,
        cancelledBy: req.user.role
      }
    });
    await adminLog.save();

    res.json({
      success: true,
      message: 'Order cancelled successfully'
    });

  } catch (error) {
    console.error('Cancel order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/orders/:id/verify-qr
// @desc    Verify QR code (restaurant owners)
router.post('/:id/verify-qr', authMiddleware, authorize('restaurant_owner'), async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('restaurant');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns the restaurant
    if (order.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to verify this QR code'
      });
    }

    // Check if QR code is expired
    if (order.qrCodeExpiry && order.qrCodeExpiry < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'QR code has expired'
      });
    }

    // Check if QR code has already been used
    if (order.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Order has already been completed'
      });
    }

    res.json({
      success: true,
      message: 'QR code verified successfully',
      data: {
        order: {
          id: order._id,
          orderNumber: order.orderNumber,
          customer: order.customer,
          items: order.items,
          status: order.status,
          scheduledTime: order.scheduledTime
        }
      }
    });

  } catch (error) {
    console.error('Verify QR code error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;