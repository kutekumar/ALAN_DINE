const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Restaurant name is required'],
    trim: true,
    maxlength: [100, 'Restaurant name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Restaurant description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  category: {
    type: String,
    required: [true, 'Restaurant category is required'],
    enum: ['Burmese', 'Chinese', 'Indian', 'Thai', 'Japanese', 'Western', 'Fast Food', 'Cafe', 'Pizza', 'Seafood', 'Vegetarian', 'Other']
  },
  address: {
    street: {
      type: String,
      required: [true, 'Street address is required']
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      default: 'Yangon'
    },
    township: {
      type: String,
      required: [true, 'Township is required']
    },
    state: {
      type: String,
      default: 'Yangon Region'
    },
    postalCode: {
      type: String
    },
    country: {
      type: String,
      default: 'Myanmar'
    }
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords) {
          return coords.length === 2 && coords[0] >= -180 && coords[0] <= 180 && coords[1] >= -90 && coords[1] <= 90;
        },
        message: 'Invalid coordinates'
      }
    }
  },
  contact: {
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^\+?(\d{1,3})?[-. (]?\d{3}[-. )]?\d{3}[-. ]?\d{4}$/, 'Please enter a valid phone number']
    },
    email: {
      type: String,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
    },
    website: {
      type: String,
      match: [/^https?:\/\/.+/, 'Please enter a valid URL']
    }
  },
  images: {
    coverImage: {
      type: String,
      default: null
    },
    gallery: [{
      type: String
    }]
  },
  operatingHours: {
    monday: { open: String, close: String, isOpen: Boolean },
    tuesday: { open: String, close: String, isOpen: Boolean },
    wednesday: { open: String, close: String, isOpen: Boolean },
    thursday: { open: String, close: String, isOpen: Boolean },
    friday: { open: String, close: String, isOpen: Boolean },
    saturday: { open: String, close: String, isOpen: Boolean },
    sunday: { open: String, close: String, isOpen: Boolean }
  },
  services: {
    dineIn: {
      type: Boolean,
      default: true
    },
    takeaway: {
      type: Boolean,
      default: true
    },
    delivery: {
      type: Boolean,
      default: false
    }
  },
  capacity: {
    dineIn: {
      type: Number,
      required: [true, 'Dine-in capacity is required'],
      min: [1, 'Capacity must be at least 1']
    },
    takeaway: {
      type: Number,
      default: 0
    }
  },
  rating: {
    average: {
      type: Number,
      default: 0,
      min: [0, 'Rating cannot be less than 0'],
      max: [5, 'Rating cannot be more than 5']
    },
    count: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'suspended', 'rejected'],
    default: 'pending'
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Restaurant owner is required']
  },
  amenities: [{
    type: String,
    enum: ['WiFi', 'Parking', 'Air Conditioning', 'Outdoor Seating', 'Family Friendly', 'Vegetarian Options', 'Halal', 'Alcohol', 'Delivery', 'Takeaway']
  }],
  paymentMethods: [{
    type: String,
    enum: ['cash', 'mpesa', 'kbzpay', 'wavepay', 'card'],
    required: [true, 'At least one payment method is required']
  }],
  isActive: {
    type: Boolean,
    default: false
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  averageDeliveryTime: {
    type: Number,
    default: 30,
    min: [10, 'Delivery time cannot be less than 10 minutes'],
    max: [120, 'Delivery time cannot be more than 120 minutes']
  },
  minimumOrder: {
    type: Number,
    default: 0,
    min: [0, 'Minimum order cannot be negative']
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

// Create geospatial index for location-based queries
restaurantSchema.index({ 'location.coordinates': '2dsphere' });

// Update updatedAt timestamp
restaurantSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Update rating when reviews are added
restaurantSchema.methods.updateRating = function(newRating) {
  const totalRating = this.rating.average * this.rating.count + newRating;
  this.rating.count += 1;
  this.rating.average = Math.round((totalRating / this.rating.count) * 100) / 100;
  return this.save();
};

// Calculate distance from a given point (in kilometers)
restaurantSchema.statics.distanceFrom = function(point, unit = 'km') {
  const coordinates = point.coordinates;
  const radius = unit === 'mi' ? 3958.8 : 6371; // Earth radius in miles or kilometers
  
  return this.aggregate([
    {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: coordinates
        },
        distanceField: 'distance',
        distanceMultiplier: 1 / radius,
        spherical: true
      }
    }
  ]);
};

module.exports = mongoose.model('Restaurant', restaurantSchema);