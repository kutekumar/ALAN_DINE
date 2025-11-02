const mongoose = require('mongoose');

const adminLogSchema = new mongoose.Schema({
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: function() {
      // Only require admin field for certain actions
      return !['login', 'logout'].includes(this.action);
    }
  },
  action: {
    type: String,
    required: true,
    enum: ['create', 'update', 'delete', 'approve', 'reject', 'suspend', 'activate', 'login', 'logout', 'view', 'export', 'import']
  },
  resource: {
    type: String,
    required: true,
    enum: ['user', 'restaurant', 'menu', 'order', 'payment', 'review', 'admin', 'system']
  },
  resourceId: {
    type: mongoose.Schema.Types.ObjectId,
    default: null
  },
  details: {
    type: Object,
    default: {}
  },
  ipAddress: {
    type: String,
    default: null
  },
  userAgent: {
    type: String,
    default: null
  },
  status: {
    type: String,
    enum: ['success', 'failed', 'pending'],
    default: 'success'
  },
  errorMessage: {
    type: String,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Create indexes for efficient querying
adminLogSchema.index({ admin: 1, createdAt: -1 });
adminLogSchema.index({ action: 1, createdAt: -1 });
adminLogSchema.index({ resource: 1, createdAt: -1 });
adminLogSchema.index({ ipAddress: 1, createdAt: -1 });
adminLogSchema.index({ status: 1, createdAt: -1 });

// Static method to get admin activity statistics
adminLogSchema.statics.getActivityStats = function(adminId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        admin: adminId ? mongoose.Types.ObjectId(adminId) : { $exists: true },
        createdAt: {
          $gte: startDate,
          $lte: endDate
        }
      }
    },
    {
      $group: {
        _id: {
          action: '$action',
          resource: '$resource',
          date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
        },
        count: { $sum: 1 },
        successCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'success'] }, 1, 0]
          }
        },
        failedCount: {
          $sum: {
            $cond: [{ $eq: ['$status', 'failed'] }, 1, 0]
          }
        }
      }
    },
    {
      $sort: { '_id.date': 1, '_id.action': 1 }
    }
  ]);
};

// Static method to get system audit trail
adminLogSchema.statics.getAuditTrail = function(resourceType, resourceId, limit = 50) {
  return this.find({
    resource: resourceType,
    resourceId: resourceId
  })
  .populate('admin', 'firstName lastName email role')
  .sort({ createdAt: -1 })
  .limit(limit);
};

// Static method to get recent system activities
adminLogSchema.statics.getRecentActivities = function(limit = 20) {
  return this.find({})
    .populate('admin', 'firstName lastName role')
    .sort({ createdAt: -1 })
    .limit(limit);
};

// Static method to get failed login attempts
adminLogSchema.statics.getFailedLogins = function(adminId, limit = 10) {
  return this.find({
    admin: adminId ? mongoose.Types.ObjectId(adminId) : { $exists: true },
    action: 'login',
    status: 'failed'
  })
  .sort({ createdAt: -1 })
  .limit(limit);
};

module.exports = mongoose.model('AdminLog', adminLogSchema);