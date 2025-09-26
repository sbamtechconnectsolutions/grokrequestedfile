// controllers/cartController.js
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const mongoose = require('mongoose');

// Get user's cart
const getCart = async (req, res) => {
  try {
    const userId = req.user.id;

    let cart = await Cart.findOne({ userId })
      .populate({
        path: 'items.productId',
        select: 'name images price discountPrice inStock stockQuantity rating category'
      });

    if (!cart) {
      cart = await Cart.create({ userId, items: [] });
    }

    // Filter out items where product no longer exists or is inactive
    const validItems = cart.items.filter(item => 
      item.productId && item.productId.isActive !== false
    );

    if (validItems.length !== cart.items.length) {
      cart.items = validItems;
      await cart.save();
    }

    // Calculate totals
    const cartData = {
      _id: cart._id,
      userId: cart.userId,
      items: cart.items.map(item => ({
        productId: item.productId._id,
        quantity: item.quantity,
        priceAtTime: item.priceAtTime,
        addedAt: item.addedAt,
        // Include product details
        name: item.productId.name,
        images: item.productId.images,
        currentPrice: item.productId.discountPrice || item.productId.price,
        inStock: item.productId.inStock,
        stockQuantity: item.productId.stockQuantity,
        rating: item.productId.rating,
        category: item.productId.category
      })),
      totalItems: cart.totalItems,
      subtotal: cart.totalPrice,
      lastModified: cart.lastModified
    };

    res.json({
      success: true,
      data: cartData,
      message: 'Cart retrieved successfully'
    });

  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve cart',
      error: error.message
    });
  }
};

// Add item to cart
const addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, quantity = 1 } = req.body;

    // Validate input
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    if (quantity < 1 || quantity > 99) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be between 1 and 99'
      });
    }

    // Check if product exists and is available
    const product = await Product.findOne({
      _id: productId,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or unavailable'
      });
    }

    if (!product.inStock || product.stockQuantity < quantity) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock available'
      });
    }

    // Get or create cart
    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = await Cart.create({ userId, items: [] });
    }

    // Check if item already exists in cart
    const existingItemIndex = cart.items.findIndex(
      item => item.productId.toString() === productId
    );

    const currentPrice = product.discountPrice || product.price;

    if (existingItemIndex > -1) {
      // Update existing item quantity
      const newQuantity = cart.items[existingItemIndex].quantity + quantity;
      
      if (newQuantity > product.stockQuantity) {
        return res.status(400).json({
          success: false,
          message: `Cannot add more items. Only ${product.stockQuantity} available in stock`
        });
      }

      cart.items[existingItemIndex].quantity = newQuantity;
      cart.items[existingItemIndex].priceAtTime = currentPrice; // Update price
    } else {
      // Add new item
      cart.items.push({
        productId,
        quantity,
        priceAtTime: currentPrice
      });
    }

    await cart.save();

    // Return updated cart
    const updatedCart = await Cart.findOne({ userId })
      .populate({
        path: 'items.productId',
        select: 'name images price discountPrice inStock stockQuantity rating'
      });

    res.json({
      success: true,
      data: {
        cart: updatedCart,
        addedItem: {
          productId,
          productName: product.name,
          quantity,
          price: currentPrice
        }
      },
      message: 'Item added to cart successfully'
    });

  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add item to cart',
      error: error.message
    });
  }
};

// Update cart item quantity
const updateCartQuantity = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, quantity } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    if (quantity < 1 || quantity > 99) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be between 1 and 99'
      });
    }

    // Check product availability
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

    if (quantity > product.stockQuantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stockQuantity} items available in stock`
      });
    }

    // Update cart
    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    const itemIndex = cart.items.findIndex(
      item => item.productId.toString() === productId
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart'
      });
    }

    // Update quantity and price
    cart.items[itemIndex].quantity = quantity;
    cart.items[itemIndex].priceAtTime = product.discountPrice || product.price;
    
    await cart.save();

    // Return updated cart
    const updatedCart = await Cart.findOne({ userId })
      .populate({
        path: 'items.productId',
        select: 'name images price discountPrice inStock stockQuantity rating'
      });

    res.json({
      success: true,
      data: updatedCart,
      message: 'Cart updated successfully'
    });

  } catch (error) {
    console.error('Update cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update cart',
      error: error.message
    });
  }
};

// Remove item from cart
const removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.body;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    const itemIndex = cart.items.findIndex(
      item => item.productId.toString() === productId
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart'
      });
    }

    // Remove item
    cart.items.splice(itemIndex, 1);
    await cart.save();

    // Return updated cart
    const updatedCart = await Cart.findOne({ userId })
      .populate({
        path: 'items.productId',
        select: 'name images price discountPrice inStock stockQuantity rating'
      });

    res.json({
      success: true,
      data: updatedCart,
      message: 'Item removed from cart successfully'
    });

  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to remove item from cart',
      error: error.message
    });
  }
};

// Clear entire cart
const clearCart = async (req, res) => {
  try {
    const userId = req.user.id;

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    cart.items = [];
    await cart.save();

    res.json({
      success: true,
      data: cart,
      message: 'Cart cleared successfully'
    });

  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear cart',
      error: error.message
    });
  }
};

// Get cart summary (for quick access)
const getCartSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    const cart = await Cart.findOne({ userId });
    
    if (!cart) {
      return res.json({
        success: true,
        data: {
          totalItems: 0,
          subtotal: 0
        },
        message: 'Cart summary retrieved'
      });
    }

    res.json({
      success: true,
      data: {
        totalItems: cart.totalItems,
        subtotal: cart.totalPrice,
        itemCount: cart.items.length
      },
      message: 'Cart summary retrieved successfully'
    });

  } catch (error) {
    console.error('Get cart summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve cart summary',
      error: error.message
    });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
  getCartSummary
};