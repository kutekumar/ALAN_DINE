const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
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
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot be more than 5']
  },
  foodRating: {
    type: Number,
    min: [1, 'Food rating must be at least 1'],
    max: [5, 'Food rating cannot be more than 5'],
    default: null
  },
  serviceRating: {
    type: Number,
    min: [1, 'Service rating must be at least 1'],
    max: [5, 'Service rating cannot be more than 5'],
    default: null
  },
  ambianceRating: {
    type: Number,
    min: [1, 'Ambiance rating must be at least 1'],
    max: [5, 'Ambiance rating cannot be more than 5'],
    default: null
  },
  valueRating: {
    type: Number,
    min: [1, 'Value rating must be at least 1'],
    max: [5, 'Value rating cannot be more than 5'],
    default: null
  },
  title: {
    type: String,
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  comment: {
    type: String,
    trim: true,
    maxlength: [1000, 'Comment cannot exceed 1000 characters']
  },
  images: [{
    type: String
  }],
  isVerified: {
    type: Boolean,
    default: true
  },
  isPublic: {
    type: Boolean,
    default: true
  },
  helpfulCount: {
    type: Number,
    default: 0
  },
  response: {
    text: {
      type: String,
      trim: true,
      maxlength: [500, 'Response cannot exceed 500 characters']
    },
    respondedAt: {
      type: Date,
      default: null
    },
    respondedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    }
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
reviewSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Ensure a customer can only review a restaurant once per order
reviewSchema.index({ customer: 1, order: 1 }, { unique: true });

// Create indexes for search and filtering
reviewSchema.index({ restaurant: 1, rating: -1 });
reviewSchema.index({ restaurant: 1, createdAt: -1 });
reviewSchema.index({ customer: 1, createdAt: -1 });

// Virtual for overall rating score
reviewSchema.virtual('overallScore').get(function() {
  const ratings = [this.rating];
  if (this.foodRating) ratings.push(this.foodRating);
  if (this.serviceRating) ratings.push(this.serviceRating);
  if (this.ambianceRating) ratings.push(this.ambianceRating);
  if (this.valueRating) ratings.push(this.valueRating);
  
  return ratings.reduce((a, b) => a + b, 0) / ratings.length;
});

// Method to increment helpful count
reviewSchema.methods.incrementHelpful = function() {
  this.helpfulCount += 1;
  return this.save();
};

// Static method to get restaurant review statistics
reviewSchema.statics.getRestaurantReviewStats = function(restaurantId) {
  return this.aggregate([
    {
      $match: {
        restaurant: mongoose.Types.ObjectId(restaurantId),
        isPublic: true
      }
    },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
        ratingDistribution: {
          $push: '$rating'
        },
        recentReviews: {
          $push: {
            rating: '$rating',
            comment: '$comment',
            createdAt: '$createdAt',
            customer: '$customer'
          }
        }
      }
    },
    {
      $project: {
        _id: 0,
        averageRating: { $round: ['$averageRating', 1] },
        totalReviews: 1,
        ratingDistribution: {
          '5': { $size: { $filter: { input: '$ratingDistribution', cond: { $eq: ['$$this', 5] } } } },
          '4': { $size: { $filter: { input: '$ratingDistribution', cond: { $eq: ['$$this', 4] } } } },
          '3': { $size: { $filter: { input: '$ratingDistribution', cond: { $eq: ['$$this', 3] } } } },
          '2': { $size: { $filter: { input: '$ratingDistribution', cond: { $eq: ['$$this', 2] } } } },
          '1': { $size: { $filter: { input: '$ratingDistribution', cond: { $eq: ['$$this', 1] } } } }
        },
        recentReviews: { $slice: ['$recentReviews', 3] }
      }
    }
  ]);
};

// Static method to get customer review history
reviewSchema.statics.getCustomerReviewHistory = function(customerId, page = 1, limit = 10) {
  return this.aggregate([
    {
      $match: {
        customer: mongoose.Types.ObjectId(customerId),
        isPublic: true
      }
    },
    {
      $lookup: {
        from: 'restaurants',
        localField: 'restaurant',
        foreignField: '_id',
        as: 'restaurant'
      }
    },
    {
      $unwind: '$restaurant'
    },
    {
      $sort: { createdAt: -1 }
    },
    {
      $skip: (page - 1) * limit
    },
    {
      $limit: limit
    },
    {
      $project: {
        _id: 1,
        rating: 1,
        title: 1,
        comment: 1,
        createdAt: 1,
        restaurant: {
          _id: 1,
          name: 1,
          images: { $arrayElemAt: ['$images.coverImage', 0] }
        }
      }
    }
  ]);
};

// Pre-save hook to update restaurant rating
reviewSchema.pre('save', async function(next) {
  if (this.isModified('rating') || this.isNew) {
    try {
      const Restaurant = mongoose.model('Restaurant');
      await Restaurant.findByIdAndUpdate(
        this.restaurant,
        { $inc: { 'rating.count': 1 } }
      );
      next();
    } catch (error) {
      next(error);
    }
  } else {
    next();
  }
});

module.exports = mongoose.model('Review', reviewSchema);