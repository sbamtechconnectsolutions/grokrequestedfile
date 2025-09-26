// controllers/productController.js
const Product = require('../models/Product');
const Review = require('../models/Review');
const mongoose = require('mongoose');

// Get all products with filters and pagination
const getProducts = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      category,
      search,
      minPrice,
      maxPrice,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      featured
    } = req.query;

    // Build filter object
    const filters = {
      isActive: true
    };

    if (category) {
      filters.category = category;
    }

    if (minPrice || maxPrice) {
      filters.price = {};
      if (minPrice) filters.price.$gte = parseFloat(minPrice);
      if (maxPrice) filters.price.$lte = parseFloat(maxPrice);
    }

    if (featured === 'true') {
      filters.isFeatured = true;
    }

    // Search functionality
    let query;
    if (search) {
      query = Product.searchProducts(search, filters);
    } else {
      query = Product.find(filters);
    }

    // Sorting
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    query = query.sort(sortOptions);

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    query = query.skip(skip).limit(parseInt(limit));

    // Execute query
    const products = await query;
    const total = await Product.countDocuments(filters);

    res.json({
      success: true,
      data: products,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      },
      message: 'Products retrieved successfully'
    });

  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve products',
      error: error.message
    });
  }
};

// Get single product with reviews
const getProduct = async (req, res) => {
  try {
    const { productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Get reviews for this product
    const reviews = await Review.find({
      productId,
      isVisible: true
    })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(20);

    // Format reviews for frontend
    const formattedReviews = reviews.map(review => ({
      _id: review._id,
      userId: review.userId,
      userName: review.user?.name || 'Anonymous',
      userAvatar: review.user?.avatar,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt,
      helpfulCount: review.helpfulCount
    }));

    res.json({
      success: true,
      data: {
        ...product.toObject(),
        reviews: formattedReviews
      },
      message: 'Product retrieved successfully'
    });

  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve product',
      error: error.message
    });
  }
};

// Get product categories
const getCategories = async (req, res) => {
  try {
    const categories = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          subcategories: { $addToSet: '$subcategory' }
        }
      },
      {
        $project: {
          category: '$_id',
          count: 1,
          subcategories: {
            $filter: {
              input: '$subcategories',
              as: 'sub',
              cond: { $ne: ['$$sub', null] }
            }
          }
        }
      },
      { $sort: { category: 1 } }
    ]);

    res.json({
      success: true,
      data: categories,
      message: 'Categories retrieved successfully'
    });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve categories',
      error: error.message
    });
  }
};

// Get featured products
const getFeaturedProducts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const products = await Product.find({
      isActive: true,
      isFeatured: true
    })
    .sort({ createdAt: -1 })
    .limit(parseInt(limit));

    res.json({
      success: true,
      data: products,
      message: 'Featured products retrieved successfully'
    });

  } catch (error) {
    console.error('Get featured products error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve featured products',
      error: error.message
    });
  }
};

// Search products with advanced filters
const searchProducts = async (req, res) => {
  try {
    const {
      q: query,
      category,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      sortBy = 'relevance',
      page = 1,
      limit = 20
    } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Search query must be at least 2 characters'
      });
    }

    // Build search filters
    const filters = {
      isActive: true
    };

    if (category) filters.category = category;
    if (minPrice || maxPrice) {
      filters.price = {};
      if (minPrice) filters.price.$gte = parseFloat(minPrice);
      if (maxPrice) filters.price.$lte = parseFloat(maxPrice);
    }
    if (minRating) filters.rating = { $gte: parseFloat(minRating) };
    if (inStock === 'true') filters.inStock = true;

    // Search with text search or regex
    const searchRegex = new RegExp(query.split(' ').join('|'), 'i');
    const searchConditions = {
      ...filters,
      $or: [
        { name: searchRegex },
        { description: searchRegex },
        { searchKeywords: { $in: query.toLowerCase().split(' ') } },
        { brand: searchRegex },
        { tags: { $in: [searchRegex] } }
      ]
    };

    let sortOptions = {};
    switch (sortBy) {
      case 'price_low':
        sortOptions.price = 1;
        break;
      case 'price_high':
        sortOptions.price = -1;
        break;
      case 'rating':
        sortOptions.rating = -1;
        break;
      case 'newest':
        sortOptions.createdAt = -1;
        break;
      default:
        sortOptions.rating = -1; // Default relevance by rating
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const [products, total] = await Promise.all([
      Product.find(searchConditions)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit)),
      Product.countDocuments(searchConditions)
    ]);

    res.json({
      success: true,
      data: products,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        limit: parseInt(limit)
      },
      query: query,
      message: `Found ${total} products matching "${query}"`
    });

  } catch (error) {
    console.error('Search products error:', error);
    res.status(500).json({
      success: false,
      message: 'Search failed',
      error: error.message
    });
  }
};

module.exports = {
  getProducts,
  getProduct,
  getCategories,
  getFeaturedProducts,
  searchProducts
};