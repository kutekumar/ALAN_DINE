const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  menuItem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MenuItem',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  notes: {
    type: String,
    maxlength: [200, 'Notes cannot exceed 200 characters']
  },
  customization: [{
    name: {
      type: String,
      required: true
    },
    option: {
      type: String,
      required: true
    },
    price: {
      type: Number,
      default: 0
    }
  }]
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true
  },
  items: [orderItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'Subtotal cannot be negative']
  },
  tax: {
    type: Number,
    default: 0,
    min: [0, 'Tax cannot be negative']
  },
  deliveryFee: {
    type: Number,
    default: 0,
    min: [0, 'Delivery fee cannot be negative']
  },
  serviceFee: {
    type: Number,
    default: 0,
    min: [0, 'Service fee cannot be negative']
  },
  total: {
    type: Number,
    required: true,
    min: [0, 'Total cannot be negative']
  },
  currency: {
    type: String,
    enum: ['MMK', 'USD'],
    default: 'MMK'
  },
  type: {
    type: String,
    enum: ['dine-in', 'takeaway', 'delivery'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'mpesa', 'kbzpay', 'wavepay', 'card'],
    required: true
  },
  paymentTransactionId: {
    type: String,
    default: null
  },
  qrCode: {
    type: String,
    default: null
  },
  qrCodeExpiry: {
    type: Date,
    default: null
  },
  scheduledTime: {
    type: Date,
    required: true
  },
  tableNumber: {
    type: String,
    default: null
  },
  deliveryAddress: {
    street: String,
    city: String,
    township: String,
    postalCode: String,
    instructions: String
  },
  specialInstructions: {
    type: String,
    maxlength: [500, 'Special instructions cannot exceed 500 characters']
  },
  estimatedPreparationTime: {
    type: Number,
    default: 30,
    min: [5, 'Preparation time must be at least 5 minutes'],
    max: [120, 'Preparation time cannot be more than 120 minutes']
  },
  actualPreparationTime: {
    type: Number,
    default: null
  },
  rating: {
    type: Number,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5'],
    default: null
  },
  review: {
    type: String,
    maxlength: [500, 'Review cannot exceed 500 characters'],
    default: null
  },
  cancellationReason: {
    type: String,
    maxlength: [200, 'Cancellation reason cannot exceed 200 characters'],
    default: null
  },
  cancelledBy: {
    type: String,
    enum: ['customer', 'restaurant', 'system'],
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update updatedAt timestamp
orderSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Generate unique order number
orderSchema.pre('save', async function(next) {
  if (this.orderNumber) return next();
  
  try {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.orderNumber = `ALAN${timestamp.slice(-6)}${random}`;
    next();
  } catch (error) {
    next(error);
  }
});

// Create indexes
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'qrCode': 1 });

// Virtual for checking if order can be cancelled
orderSchema.virtual('canBeCancelled').get(function() {
  return ['pending', 'confirmed'].includes(this.status);
});

// Virtual for checking if order can be rated
orderSchema.virtual('canBeRated').get(function() {
  return ['completed'].includes(this.status) && !this.rating;
});

// Method to update order status
orderSchema.methods.updateStatus = function(newStatus, notes = '') {
  const validStatusTransitions = {
    'pending': ['confirmed', 'cancelled'],
    'confirmed': ['preparing', 'cancelled'],
    'preparing': ['ready', 'cancelled'],
    'ready': ['completed', 'cancelled'],
    'completed': ['refunded'],
    'cancelled': [],
    'refunded': []
  };

  if (!validStatusTransitions[this.status].includes(newStatus)) {
    throw new Error(`Invalid status transition from ${this.status} to ${newStatus}`);
  }

  this.status = newStatus;
  
  // Set actual preparation time when moving to ready
  if (newStatus === 'ready' && !this.actualPreparationTime) {
    this.actualPreparationTime = Math.round((Date.now() - this.createdAt) / 60000); // in minutes
  }

  return this.save();
};

// Static method to get order statistics for a restaurant
orderSchema.statics.getRestaurantStats = function(restaurantId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        restaurant: mongoose.Types.ObjectId(restaurantId),
        createdAt: {
          $gte: startDate,
          $lte: endDate
        },
        status: { $in: ['completed', 'ready'] }
      }
    },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$total' },
        averageOrderValue: { $avg: '$total' },
        dineInOrders: {
          $sum: {
            $cond: [{ $eq: ['$type', 'dine-in'] }, 1, 0]
          }
        },
        takeawayOrders: {
          $sum: {
            $cond: [{ $eq: ['$type', 'takeaway'] }, 1, 0]
          }
        },
        deliveryOrders: {
          $sum: {
            $cond: [{ $eq: ['$type', 'delivery'] }, 1, 0]
          }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('Order', orderSchema);