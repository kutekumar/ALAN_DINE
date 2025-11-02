const express = require('express');
const { body, validationResult } = require('express-validator');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const { authMiddleware, authorize } = require('../middleware/auth');
const { errorHandler } = require('../middleware/errorHandler');
const AdminLog = require('../models/AdminLog');

// Mock payment providers (in production, these would be real integrations)
const mockPaymentProviders = {
  mpesa: {
    process: async (amount, currency, customer, reference) => {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
      
      const isSuccess = Math.random() > 0.1; // 90% success rate
      
      return {
        success: isSuccess,
        transactionId: `MPESA${Date.now()}${Math.floor(Math.random() * 10000)}`,
        reference,
        message: isSuccess ? 'Payment successful' : 'Payment failed'
      };
    }
  },
  kbzpay: {
    process: async (amount, currency, customer, reference) => {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
      
      const isSuccess = Math.random() > 0.1; // 90% success rate
      
      return {
        success: isSuccess,
        transactionId: `KBZ${Date.now()}${Math.floor(Math.random() * 10000)}`,
        reference,
        message: isSuccess ? 'Payment successful' : 'Payment failed'
      };
    }
  },
  wavepay: {
    process: async (amount, currency, customer, reference) => {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
      
      const isSuccess = Math.random() > 0.1; // 90% success rate
      
      return {
        success: isSuccess,
        transactionId: `WAVE${Date.now()}${Math.floor(Math.random() * 10000)}`,
        reference,
        message: isSuccess ? 'Payment successful' : 'Payment failed'
      };
    }
  }
};

const router = express.Router();

// @route   POST /api/payments/process
// @desc    Process payment for an order
// @access  Private (Customer)
router.post('/process', authMiddleware, authorize('customer'), [
  body('orderId').isMongoId().withMessage('Invalid order ID'),
  body('paymentMethod').isIn(['mpesa', 'kbzpay', 'wavepay', 'card']).withMessage('Invalid payment method')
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

    const { orderId, paymentMethod } = req.body;

    // Get order details
    const order = await Order.findById(orderId)
      .populate('restaurant')
      .populate('customer');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user owns this order
    if (order.customer._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to process payment for this order'
      });
    }

    // Check if order already has payment
    const existingPayment = await Payment.findOne({ order: orderId });
    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: 'Payment already processed for this order'
      });
    }

    // Check if payment is already completed
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Order is already paid for'
      });
    }

    // Process payment
    const provider = mockPaymentProviders[paymentMethod];
    if (!provider) {
      return res.status(400).json({
        success: false,
        message: 'Payment method not supported'
      });
    }

    const paymentReference = `PAY${Date.now()}${Math.floor(Math.random() * 10000)}`;
    
    try {
      const paymentResult = await provider.process(
        order.total,
        order.currency,
        order.customer,
        paymentReference
      );

      // Create payment record
      const payment = new Payment({
        order: order._id,
        customer: order.customer._id,
        restaurant: order.restaurant._id,
        amount: order.total,
        currency: order.currency,
        paymentMethod,
        provider: paymentMethod,
        transactionId: paymentResult.transactionId,
        referenceNumber: paymentReference,
        status: paymentResult.success ? 'success' : 'failed',
        providerResponse: paymentResult,
        processedAt: new Date()
      });

      await payment.save();

      // Update order payment status
      order.paymentStatus = paymentResult.success ? 'paid' : 'failed';
      order.paymentTransactionId = paymentResult.transactionId;
      await order.save();

      // Log payment processing
      const adminLog = new AdminLog({
        admin: req.user._id,
        action: 'create',
        resource: 'payment',
        resourceId: payment._id,
        details: { 
          orderId: order._id,
          amount: order.total,
          paymentMethod,
          status: paymentResult.success ? 'success' : 'failed'
        }
      });
      await adminLog.save();

      if (paymentResult.success) {
        // Generate QR code if payment is successful
        const QRCode = require('qrcode');
        const qrData = {
          orderId: order.orderNumber,
          restaurant: order.restaurant.name,
          customer: order.customer.fullName,
          total: order.total,
          scheduledTime: order.scheduledTime,
          type: order.type
        };

        const qrCode = await QRCode.toDataURL(JSON.stringify(qrData));
        order.qrCode = qrCode;
        order.qrCodeExpiry = new Date(Date.now() + parseInt(process.env.QR_CODE_EXPIRY_MINUTES) * 60000);
        await order.save();

        res.json({
          success: true,
          message: 'Payment processed successfully',
          data: {
            payment: {
              transactionId: payment.transactionId,
              amount: payment.amount,
              status: payment.status,
              qrCode
            },
            order: {
              id: order._id,
              orderNumber: order.orderNumber,
              status: order.status,
              paymentStatus: order.paymentStatus
            }
          }
        });
      } else {
        res.json({
          success: false,
          message: paymentResult.message,
          data: {
            payment: {
              transactionId: payment.transactionId,
              amount: payment.amount,
              status: payment.status,
              failureReason: paymentResult.message
            }
          }
        });
      }

    } catch (paymentError) {
      console.error('Payment processing error:', paymentError);
      
      // Create failed payment record
      const failedPayment = new Payment({
        order: order._id,
        customer: order.customer._id,
        restaurant: order.restaurant._id,
        amount: order.total,
        currency: order.currency,
        paymentMethod,
        provider: paymentMethod,
        transactionId: `FAILED${Date.now()}`,
        status: 'failed',
        failureReason: paymentError.message,
        processedAt: new Date()
      });

      await failedPayment.save();
      order.paymentStatus = 'failed';
      await order.save();

      res.status(500).json({
        success: false,
        message: 'Payment processing failed',
        data: {
          payment: {
            transactionId: failedPayment.transactionId,
            amount: failedPayment.amount,
            status: failedPayment.status,
            failureReason: failedPayment.failureReason
          }
        }
      });
    }

  } catch (error) {
    console.error('Process payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/payments/:id
// @desc    Get payment details
// @access  Private (Customer & Restaurant Owner & Admin)
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('order', 'orderNumber status total scheduledTime')
      .populate('customer', 'firstName lastName phone')
      .populate('restaurant', 'name');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Check if user is authorized to view this payment
    if (req.user.role === 'customer' && payment.customer._id.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this payment'
      });
    }

    if (req.user.role === 'restaurant_owner' && payment.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this payment'
      });
    }

    res.json({
      success: true,
      data: {
        payment
      }
    });

  } catch (error) {
    console.error('Get payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   GET /api/payments/order/:orderId
// @desc    Get payment for a specific order
// @access  Private (Customer & Restaurant Owner)
router.get('/order/:orderId', authMiddleware, async (req, res) => {
  try {
    const orderId = req.params.orderId;

    // Get order to check authorization
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if user is authorized to view this payment
    if (req.user.role === 'customer' && order.customer.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this payment'
      });
    }

    if (req.user.role === 'restaurant_owner' && order.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this payment'
      });
    }

    const payment = await Payment.findOne({ order: orderId });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found for this order'
      });
    }

    res.json({
      success: true,
      data: {
        payment
      }
    });

  } catch (error) {
    console.error('Get payment by order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @route   POST /api/payments/:id/refund
// @desc    Process payment refund (Admin & Restaurant Owner)
router.post('/:id/refund', authMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;

    const payment = await Payment.findById(req.params.id)
      .populate('order')
      .populate('restaurant');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Check if user is authorized to process refund
    if (req.user.role === 'restaurant_owner' && payment.restaurant.owner.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to process refund for this payment'
      });
    }

    // Check if payment can be refunded
    if (payment.status !== 'success') {
      return res.status(400).json({
        success: false,
        message: 'Only successful payments can be refunded'
      });
    }

    // Check if payment is already refunded
    if (payment.status === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'Payment has already been refunded'
      });
    }

    try {
      // Process refund (in production, this would call the payment provider's refund API)
      await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
      
      const isSuccess = Math.random() > 0.05; // 95% success rate
      
      if (isSuccess) {
        await payment.processRefund(payment.amount, reason || 'Customer request');

        // Update order status
        const order = payment.order;
        if (order.status === 'completed') {
          order.status = 'cancelled';
          order.cancellationReason = 'Refunded';
          order.cancelledBy = 'system';
          await order.save();
        }

        // Log refund
        const adminLog = new AdminLog({
          admin: req.user._id,
          action: 'update',
          resource: 'payment',
          resourceId: payment._id,
          details: { 
            field: 'status',
            previousValue: 'success',
            newValue: 'refunded',
            reason
          }
        });
        await adminLog.save();

        res.json({
          success: true,
          message: 'Refund processed successfully',
          data: {
            payment: {
              id: payment._id,
              transactionId: payment.transactionId,
              amount: payment.amount,
              status: payment.status
            }
          }
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Refund processing failed'
        });
      }

    } catch (refundError) {
      console.error('Refund processing error:', refundError);
      res.status(500).json({
        success: false,
        message: 'Refund processing failed'
      });
    }

  } catch (error) {
    console.error('Process refund error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;