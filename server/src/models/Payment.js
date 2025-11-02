const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true,
    unique: true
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
  amount: {
    type: Number,
    required: true,
    min: [0, 'Amount cannot be negative']
  },
  currency: {
    type: String,
    enum: ['MMK', 'USD'],
    default: 'MMK'
  },
  paymentMethod: {
    type: String,
    enum: ['mpesa', 'kbzpay', 'wavepay', 'card'],
    required: true
  },
  provider: {
    type: String,
    enum: ['mpesa', 'kbzpay', 'wavepay', 'stripe'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'success', 'failed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  transactionId: {
    type: String,
    required: true,
    unique: true
  },
  referenceNumber: {
    type: String,
    default: null
  },
  providerResponse: {
    type: Object,
    default: {}
  },
  failureReason: {
    type: String,
    default: null
  },
  processedAt: {
    type: Date,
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
paymentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Generate unique transaction ID
paymentSchema.pre('save', async function(next) {
  if (this.transactionId) return next();
  
  try {
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.transactionId = `TXN${timestamp.slice(-8)}${random}`;
    next();
  } catch (error) {
    next(error);
  }
});

// Create indexes
paymentSchema.index({ order: 1 });
paymentSchema.index({ customer: 1 });
paymentSchema.index({ restaurant: 1 });
paymentSchema.index({ transactionId: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ createdAt: -1 });

// Static method to get payment statistics
paymentSchema.statics.getPaymentStats = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        createdAt: {
          $gte: startDate,
          $lte: endDate
        },
        status: { $in: ['success', 'refunded'] }
      }
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: { $cond: [{ $eq: ['$status', 'success'] }, '$amount', 0] } },
        totalRefunds: { $sum: { $cond: [{ $eq: ['$status', 'refunded'] }, '$amount', 0] } },
        successfulPayments: {
          $sum: {
            $cond: [{ $eq: ['$status', 'success'] }, 1, 0]
          }
        },
        failedPayments: {
          $sum: {
            $cond: [{ $eq: ['$status', 'failed'] }, 1, 0]
          }
        },
        paymentMethods: {
          $push: '$paymentMethod'
        }
      }
    },
    {
      $project: {
        _id: 0,
        totalRevenue: 1,
        totalRefunds: 1,
        netRevenue: { $subtract: ['$totalRevenue', '$totalRefunds'] },
        successfulPayments: 1,
        failedPayments: 1,
        paymentMethodStats: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: ['$paymentMethods'] },
              as: 'method',
              in: {
                k: '$$method',
                v: {
                  $size: {
                    $filter: {
                      input: '$paymentMethods',
                      cond: { $eq: ['$$this', '$$method'] }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  ]);
};

// Static method to get daily payment summary
paymentSchema.statics.getDailyPaymentSummary = function(startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        createdAt: {
          $gte: startDate,
          $lte: endDate
        },
        status: 'success'
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' },
          paymentMethod: '$paymentMethod'
        },
        amount: { $sum: '$amount' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
    },
    {
      $project: {
        _id: 0,
        date: {
          $dateFromParts: {
            year: '$_id.year',
            month: '$_id.month',
            day: '$_id.day'
          }
        },
        paymentMethod: '$_id.paymentMethod',
        amount: 1,
        count: 1
      }
    }
  ]);
};

// Method to process payment refund
paymentSchema.methods.processRefund = function(amount, reason = '') {
  if (this.status !== 'success') {
    throw new Error('Only successful payments can be refunded');
  }

  if (amount > this.amount) {
    throw new Error('Refund amount cannot exceed original payment amount');
  }

  this.status = 'refunded';
  this.providerResponse.refundReason = reason;
  this.providerResponse.refundAmount = amount;
  this.providerResponse.refundedAt = new Date();

  return this.save();
};

module.exports = mongoose.model('Payment', paymentSchema);