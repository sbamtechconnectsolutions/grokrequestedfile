'use client'

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Search, SlidersHorizontal, ShoppingCart, Star, Plus, Minus, Check, CheckCircle, Loader, AlertCircle } from 'lucide-react';
import DashboardNavbar from '@/components/common/DashboardNavbar';

// Types
interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  discountPrice?: number;
  images: string[];
  category: string;
  subcategory?: string;
  brand?: string;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockQuantity: number;
  tags: string[];
  specifications?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

interface CartItem {
  productId: string;
  quantity: number;
  addedAt: string;
}

interface Review {
  _id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  location: string;
  notificationCount: number;
  pet: {
    name: string;
    profileImageUrl: string;
  };
  chatNotifications: number;
  cartItems: number;
}

// API Functions with proper URL validation
const api = {
  // Get API URL with validation
  getApiUrl: () => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
    if (!apiUrl) {
      throw new Error('API URL is not configured. Please check your .env.local file');
    }
    return apiUrl;
  },

  // Fetch all products with filters
  async getProducts(filters: { category?: string; search?: string; minPrice?: number; maxPrice?: number; page?: number; limit?: number } = {}) {
    const token = localStorage.getItem('lucacify-token');
    const queryParams = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        queryParams.append(key, value.toString());
      }
    });

    const apiUrl = this.getApiUrl();
    console.log('Making request to:', `${apiUrl}/products?${queryParams}`);

    const response = await fetch(`${apiUrl}/products?${queryParams}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch products: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Fetch single product details with reviews
  async getProduct(productId: string) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/products/${productId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch product details: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Get user's cart
  async getCart() {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/cart`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch cart: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Fetch user dashboard data
  async getUserDashboard() {
    const token = localStorage.getItem('lucacify-token');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const apiUrl = this.getApiUrl();
    console.log('Making request to:', `${apiUrl}/api/user/dashboard`);

    const response = await fetch(`${apiUrl}/api/user/dashboard`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('lucacify-token');
        throw new Error('Authentication failed');
      }
      throw new Error(`Failed to fetch user data: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Add item to cart
  async addToCart(productId: string, quantity: number) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/cart/add`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ productId, quantity }),
    });

    if (!response.ok) {
      throw new Error(`Failed to add item to cart: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Update cart item quantity
  async updateCartQuantity(productId: string, quantity: number) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/cart/update`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ productId, quantity }),
    });

    if (!response.ok) {
      throw new Error(`Failed to update cart: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Remove item from cart
  async removeFromCart(productId: string) {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/cart/remove`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ productId }),
    });

    if (!response.ok) {
      throw new Error(`Failed to remove item from cart: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },

  // Create order
  async createOrder(selectedItems: string[], paymentMethod: string = 'flutterwave') {
    const token = localStorage.getItem('lucacify-token');
    const apiUrl = this.getApiUrl();
    
    const response = await fetch(`${apiUrl}/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ selectedItems, paymentMethod }),
    });

    if (!response.ok) {
      throw new Error(`Failed to create order: ${response.status} ${response.statusText}`);
    }

    return response.json();
  },
};

// Main Shop Flow Component
export default function ShopFlow() {
  const router = useRouter();
  const [view, setView] = useState('shop');
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [selectedCartItems, setSelectedCartItems] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  
  // User data for navbar
  const [userData, setUserData] = useState<UserData>({
    id: '', name: '', email: '', avatar: null, role: '',
    location: '', notificationCount: 0, pet: { name: '', profileImageUrl: '' },
    chatNotifications: 0, cartItems: 0,
  });

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('lucacify-token');
        
        if (!token) {
          router.push('/auth/login');
          return;
        }

        // Validate API URL first
        try {
          api.getApiUrl();
        } catch (err) {
          console.error('API URL configuration error:', err);
          setError('API configuration missing. Please check your .env.local file');
          return;
        }

        // Load user dashboard data, products and cart concurrently
        const [dashboardRes, productsRes, cartRes] = await Promise.allSettled([
          api.getUserDashboard(),
          api.getProducts({ limit: 20 }),
          api.getCart(),
        ]);

        // Handle dashboard data
        if (dashboardRes.status === 'fulfilled') {
          const data = dashboardRes.value;
          setUserData({
            id: data.user.id,
            name: data.user.name || 'User',
            email: data.user.email || '',
            avatar: data.user.avatar,
            role: data.user.role || 'user',
            location: data.user.location || 'Ikeja, Lagos',
            notificationCount: data.counts.notifications || 0,
            pet: {
              name: data.pets[0]?.name || 'No pet yet',
              profileImageUrl: data.pets[0]?.image_url || 'https://placehold.co/40x40/A8D5BA/333333?text=P',
            },
            chatNotifications: data.counts.chatNotifications || 0,
            cartItems: data.counts.cartItems || 0,
          });
        } else {
          console.error('Failed to load user dashboard data:', dashboardRes.reason);
          // Try to get pet name from localStorage as fallback
          const petName = localStorage.getItem('selectedPetName');
          if (petName) {
            setUserData(prev => ({ ...prev, pet: { ...prev.pet, name: petName } }));
          }
        }

        // Handle products data
        if (productsRes.status === 'fulfilled' && productsRes.value.success) {
          setProducts(productsRes.value.data);
        } else {
          console.error('Failed to load products:', productsRes.status === 'rejected' ? productsRes.reason : 'Unknown error');
        }

        // Handle cart data
        if (cartRes.status === 'fulfilled' && cartRes.value.success) {
          setCart(cartRes.value.data.items || []);
          setUserData(prev => ({ ...prev, cartItems: cartRes.value.data.items?.length || 0 }));
        } else {
          console.error('Failed to load cart:', cartRes.status === 'rejected' ? cartRes.reason : 'Unknown error');
        }
        // Check URL parameters for initial view
      const urlParams = new URLSearchParams(window.location.search);
      const initialView = urlParams.get('view');
      if (initialView === 'cart') {
        setView('cart');
        // Clean up URL
        window.history.replaceState({}, '', window.location.pathname);
      }
      } catch (err) {
        console.error('Failed to load shop data:', err);
        setError('Failed to load shop data. Please try again.');
        
        // Check for authentication error
        if (err instanceof Error && err.message.includes('Authentication failed')) {
          router.push('/auth/login');
        }
      } finally {
        setLoading(false);
      }
    };

    loadInitialData();
  }, [router]);

  // Handle adding to cart
  const handleAddToCart = async (product: Product, quantity: number) => {
    try {
      // Check if item already exists
      const existingItem = cart.find(item => item.productId === product._id);
      
      if (existingItem) {
        throw new Error('Item already in cart. Go to cart to update quantity.');
      }

      const response = await api.addToCart(product._id, quantity);
      
      if (response.success) {
        // Update local cart state
        setCart(prev => [...prev, { productId: product._id, quantity, addedAt: new Date().toISOString() }]);
        setUserData(prev => ({ ...prev, cartItems: prev.cartItems + 1 }));
        
        // Show success message or navigate back
        setView('shop');
      }
    } catch (error) {
      console.error('Failed to add to cart:', error);
      alert(error instanceof Error ? error.message : 'Failed to add item to cart');
    }
  };

  // Handle cart quantity updates
  const handleUpdateCartQuantity = async (productId: string, newQuantity: number) => {
    try {
      if (newQuantity < 1) return;
      
      await api.updateCartQuantity(productId, newQuantity);
      setCart(prev => prev.map(item => 
        item.productId === productId ? { ...item, quantity: newQuantity } : item
      ));
    } catch (error) {
      console.error('Failed to update cart:', error);
      alert('Failed to update cart item');
    }
  };

  // Handle removing from cart
  const handleRemoveFromCart = async (productId: string) => {
    try {
      await api.removeFromCart(productId);
      setCart(prev => prev.filter(item => item.productId !== productId));
      setUserData(prev => ({ ...prev, cartItems: prev.cartItems - 1 }));
    } catch (error) {
      console.error('Failed to remove from cart:', error);
      alert('Failed to remove item from cart');
    }
  };

  // Handle checkout
  const handleCheckout = async () => {
    try {
      if (selectedCartItems.length === 0) {
        alert('Please select items to checkout');
        return;
      }

      const response = await api.createOrder(selectedCartItems);
      
      if (response.success) {
        // Redirect to payment gateway or show payment modal
        setView('payment');
      }
    } catch (error) {
      console.error('Failed to create order:', error);
      alert('Failed to proceed to checkout');
    }
  };

  // Handle payment success
  const handlePaymentSuccess = () => {
    // Remove purchased items from cart
    setCart(prev => prev.filter(item => !selectedCartItems.includes(item.productId)));
    setSelectedCartItems([]);
    setUserData(prev => ({ ...prev, cartItems: prev.cartItems - selectedCartItems.length }));
    setView('success');
  };

  // Filter products based on search and category
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           product.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = !selectedCategory || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  // Handle product search
  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length > 2) {
      try {
        const response = await api.getProducts({ search: query, limit: 20 });
        if (response.success) {
          setProducts(response.data);
        }
      } catch (error) {
        console.error('Search failed:', error);
      }
    }
  };

  // Handle user data updates from navbar (including tab changes)
  const handleUserDataUpdate = (updatedUserData: UserData) => {
    setUserData(updatedUserData);
  };

  // Render current view
  const renderView = () => {
    switch (view) {
      case 'productDetail':
        return <ProductDetailPage 
          product={activeProduct} 
          onAddToCart={handleAddToCart} 
          onBack={() => setView('shop')} 
          cartCount={cart.length} 
        />;
      case 'cart':
        return <CartPage 
          cart={cart} 
          products={products} 
          onUpdateQuantity={handleUpdateCartQuantity} 
          onRemoveItem={handleRemoveFromCart}
          onCheckout={handleCheckout} 
          selectedItems={selectedCartItems} 
          setSelectedItems={setSelectedCartItems} 
          onBack={() => setView('shop')} 
        />;
      case 'payment':
        return <PaymentPage 
          onPaymentSuccess={handlePaymentSuccess} 
          onBack={() => setView('cart')} 
        />;
      case 'success':
        return <SuccessPage onBack={() => setView('shop')} />;
      case 'shop':
      default:
        return <ShopPage 
          products={filteredProducts} 
          onProductClick={async (p) => { 
            try {
              const response = await api.getProduct(p._id);
              if (response.success) {
                setActiveProduct(response.data);
                setView('productDetail');
              }
            } catch (error) {
              console.error('Failed to load product details:', error);
              setActiveProduct(p);
              setView('productDetail');
            }
          }} 
          onCartClick={() => setView('cart')} 
          cartCount={cart.length}
          searchQuery={searchQuery}
          onSearch={handleSearch}
          loading={loading}
          error={error}
          onRetry={() => window.location.reload()}
        />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardNavbar 
        userData={userData} 
        onUserDataUpdate={handleUserDataUpdate}
      />
      {renderView()}
    </div>
  );
}

// Rest of the components remain the same with minor improvements...

// Shop Page Component
const ShopPage = ({ 
  products, 
  onProductClick, 
  onCartClick, 
  cartCount, 
  searchQuery, 
  onSearch, 
  loading, 
  error, 
  onRetry 
}: {
  products: Product[];
  onProductClick: (product: Product) => void;
  onCartClick: () => void;
  cartCount: number;
  searchQuery: string;
  onSearch: (query: string) => void;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) => {
  const router = useRouter();

  if (loading) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-center h-96">
          <div className="flex flex-col items-center space-y-4">
            <Loader className="h-8 w-8 animate-spin text-blue-500" />
            <p className="text-gray-600">Loading products...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-center h-96">
          <div className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={onRetry}
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600"
            >
              Try Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <header className="flex items-center justify-between mb-8">
        <button 
          onClick={() => router.push('/dashboard/user')}
          className="p-2 rounded-full hover:bg-gray-200 transition"
        >
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Shop products</h1>
        <button onClick={onCartClick} className="relative p-2 rounded-full hover:bg-gray-200 transition">
          <ShoppingCart className="h-6 w-6 text-gray-700" />
          {cartCount > 0 && (
            <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </button>
      </header>

      <div className="flex items-center space-x-4 mb-8">
        <div className="relative flex-grow">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"/>
          <input 
            type="text" 
            placeholder="Search products" 
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            className="w-full bg-white rounded-full py-3 pl-12 pr-4 shadow-sm border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <button className="p-3 rounded-full bg-white shadow-sm border border-gray-200 hover:bg-gray-100 transition">
          <SlidersHorizontal className="h-5 w-5 text-gray-700" />
        </button>
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <ShoppingCart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-600 mb-2">No products found</h3>
          <p className="text-gray-500">Try adjusting your search or check back later for new products.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {products.map(product => (
            <ProductCard key={product._id} product={product} onClick={() => onProductClick(product)} />
          ))}
        </div>
      )}
    </div>
  );
};

// Product Card Component (unchanged)
const ProductCard = ({ product, onClick }: { product: Product; onClick: () => void }) => (
  <div 
    onClick={onClick} 
    className="bg-white rounded-2xl shadow-md p-4 cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
  >
    <div className="bg-gray-100 rounded-lg mb-4 aspect-square flex items-center justify-center overflow-hidden">
      <img 
        src={product.images[0] || 'https://placehold.co/300x300/DBEAFE/1E40AF?text=Product'} 
        alt={product.name} 
        className="w-full h-full object-cover rounded-lg"
        onError={(e) => {
          e.currentTarget.src = 'https://placehold.co/300x300/DBEAFE/1E40AF?text=Product';
        }}
      />
    </div>
    <h3 className="font-bold text-gray-800 text-sm mb-1 line-clamp-2">{product.name}</h3>
    <div className="flex items-center justify-between mt-2">
      <div className="flex flex-col">
        {product.discountPrice ? (
          <>
            <span className="font-bold text-blue-600 text-lg">${product.discountPrice}</span>
            <span className="text-xs text-gray-400 line-through">${product.price}</span>
          </>
        ) : (
          <span className="font-bold text-blue-600 text-lg">${product.price}</span>
        )}
      </div>
      <div className="flex items-center">
        <Star className="h-3 w-3 text-yellow-400 fill-current mr-1" />
        <span className="text-xs text-gray-600">{product.rating.toFixed(1)}</span>
      </div>
    </div>
    {!product.inStock && (
      <div className="mt-2">
        <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full">Out of Stock</span>
      </div>
    )}
  </div>
);

// Product Detail Page Component (unchanged except for minor error handling improvements)
const ProductDetailPage = ({ 
  product, 
  onAddToCart, 
  onBack, 
  cartCount 
}: {
  product: Product | null;
  onAddToCart: (product: Product, quantity: number) => void;
  onBack: () => void;
  cartCount: number;
}) => {
  const [quantity, setQuantity] = useState(1);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);

  // Load reviews when product changes
  useEffect(() => {
    if (product?._id) {
      const loadReviews = async () => {
        try {
          setLoadingReviews(true);
          const response = await api.getProduct(product._id);
          if (response.success && response.data.reviews) {
            setReviews(response.data.reviews);
          }
        } catch (error) {
          console.error('Failed to load reviews:', error);
          setReviews([]); // Set empty array on error
        } finally {
          setLoadingReviews(false);
        }
      };
      loadReviews();
    }
  }, [product?._id]);

  if (!product) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-center h-96">
          <Loader className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      </div>
    );
  }

  const effectivePrice = product.discountPrice || product.price;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
      <header className="flex items-center justify-between mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-200 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <div className="relative">
          <ShoppingCart className="h-6 w-6 text-gray-700" />
          {cartCount > 0 && (
            <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Product Images */}
        <div>
          <div className="bg-gray-100 rounded-2xl p-8 flex items-center justify-center aspect-square mb-4">
            <img 
              src={product.images[selectedImageIndex] || 'https://placehold.co/300x300/DBEAFE/1E40AF?text=Product'} 
              alt={product.name} 
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.src = 'https://placehold.co/300x300/DBEAFE/1E40AF?text=Product';
              }}
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex space-x-2 overflow-x-auto">
              {product.images.map((image, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedImageIndex(index)}
                  className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 ${
                    selectedImageIndex === index ? 'border-blue-500' : 'border-gray-200'
                  }`}
                >
                  <img 
                    src={image} 
                    alt={`${product.name} ${index + 1}`} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.src = 'https://placehold.co/64x64/DBEAFE/1E40AF?text=P';
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div>
          <div className="flex justify-between items-start mb-2">
            <h1 className="text-3xl font-bold text-gray-800">{product.name}</h1>
            <span className={`font-semibold text-sm px-3 py-1 rounded-full ${
              product.inStock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {product.inStock ? `In stock (${product.stockQuantity})` : 'Out of stock'}
            </span>
          </div>

          <div className="flex items-center mb-4">
            <div className="flex items-center mr-4">
              {[...Array(5)].map((_, i) => (
                <Star 
                  key={i} 
                  className={`h-5 w-5 ${i < Math.round(product.rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                />
              ))}
              <span className="ml-2 text-gray-600">({product.reviewCount} reviews)</span>
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center space-x-2">
              <span className="text-3xl font-bold text-blue-600">${effectivePrice}</span>
              {product.discountPrice && (
                <span className="text-xl text-gray-400 line-through">${product.price}</span>
              )}
            </div>
          </div>

          {/* Quantity Selector */}
          <div className="flex items-center justify-center space-x-6 bg-white rounded-full p-2 shadow-sm w-fit mx-auto mb-8">
            <button 
              onClick={() => setQuantity(q => Math.max(1, q - 1))} 
              className="p-2 rounded-full bg-gray-100 hover:bg-gray-200"
            >
              <Minus className="h-5 w-5"/>
            </button>
            <span className="text-2xl font-bold w-12 text-center">{quantity}</span>
            <button 
              onClick={() => setQuantity(q => Math.min(product.stockQuantity, q + 1))} 
              className="p-2 rounded-full bg-gray-100 hover:bg-gray-200"
              disabled={quantity >= product.stockQuantity}
            >
              <Plus className="h-5 w-5"/>
            </button>
          </div>

          {/* Product Description */}
          <div className="mb-6">
            <h3 className="font-bold text-lg mb-2">About product</h3>
            <p className="text-gray-600">{product.description}</p>
          </div>

          {/* Product Specifications */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="mb-6">
              <h3 className="font-bold text-lg mb-2">Specifications</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                {Object.entries(product.specifications).map(([key, value]) => (
                  <div key={key} className="flex justify-between py-1">
                    <span className="text-gray-600 capitalize">{key}:</span>
                    <span className="font-medium">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reviews */}
          <div className="mb-6">
            <h3 className="font-bold text-lg mb-2">Reviews ({reviews.length})</h3>
            {loadingReviews ? (
              <div className="flex items-center justify-center py-8">
                <Loader className="h-6 w-6 animate-spin text-blue-500" />
              </div>
            ) : reviews.length > 0 ? (
              <div className="space-y-4 max-h-64 overflow-y-auto">
                {reviews.map((review) => (
                  <div key={review._id} className="bg-white p-4 rounded-lg shadow-sm">
                    <div className="flex items-center mb-2">
                      <img 
                        src={review.userAvatar || 'https://placehold.co/32x32/DBEAFE/1E40AF?text=U'} 
                        alt={review.userName}
                        className="w-8 h-8 rounded-full mr-3"
                        onError={(e) => {
                          e.currentTarget.src = 'https://placehold.co/32x32/DBEAFE/1E40AF?text=U';
                        }}
                      />
                      <div>
                        <p className="font-semibold text-sm">{review.userName}</p>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              className={`h-3 w-3 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">{review.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No reviews yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Add to Cart Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-sm p-4 shadow-t-lg">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <span className="text-3xl font-bold text-gray-800">${(effectivePrice * quantity).toFixed(2)}</span>
          <button 
            onClick={() => onAddToCart(product, quantity)} 
            disabled={!product.inStock || quantity > product.stockQuantity}
            className="bg-blue-600 text-white font-bold py-3 px-8 rounded-full hover:bg-blue-700 transition flex items-center disabled:bg-gray-400 disabled:cursor-not-allowed"
          >
            <ShoppingCart className="h-5 w-5 mr-2"/>
            {product.inStock ? 'Add to cart' : 'Out of stock'}
          </button>
        </div>
      </div>
    </div>
  );
};

// Cart Page Component
const CartPage = ({ 
  cart, 
  products, 
  onUpdateQuantity, 
  onRemoveItem,
  onCheckout, 
  selectedItems, 
  setSelectedItems, 
  onBack 
}: {
  cart: CartItem[];
  products: Product[];
  onUpdateQuantity: (productId: string, newQuantity: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
  selectedItems: string[];
  setSelectedItems: (items: string[]) => void;
  onBack: () => void;
}) => {
  const cartDetails = useMemo(() => {
    return cart.map(item => {
      const product = products.find(p => p._id === item.productId);
      return { ...item, ...product };
    }).filter(item => item.name); // Filter out items where product wasn't found
  }, [cart, products]);

  const handleSelect = (productId: string) => {
    setSelectedItems(
      selectedItems.includes(productId) 
        ? selectedItems.filter(id => id !== productId)
        : [...selectedItems, productId]
    );
  };
  
  const handleSelectAll = () => {
    if (selectedItems.length === cartDetails.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(cartDetails.map(item => item.productId));
    }
  };

  const subtotal = useMemo(() => {
    return selectedItems.reduce((total, id) => {
      const item = cartDetails.find(i => i.productId === id);
      if (item) {
        const price = item.discountPrice || item.price || 0;
        return total + (price * item.quantity);
      }
      return total;
    }, 0);
  }, [selectedItems, cartDetails]);

  const deliveryFee = 13;
  const total = subtotal + (subtotal > 0 ? deliveryFee : 0);

  if (cartDetails.length === 0) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-200 transition">
            <ChevronLeft className="h-6 w-6 text-gray-700" />
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Cart</h1>
          <div></div>
        </header>
        
        <div className="text-center py-12">
          <ShoppingCart className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-600 mb-2">Your cart is empty</h3>
          <p className="text-gray-500 mb-6">Add some products to get started</p>
          <button 
            onClick={onBack}
            className="bg-blue-500 text-white px-6 py-3 rounded-full hover:bg-blue-600 transition"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto pb-32">
      <header className="flex items-center justify-between mb-8">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-200 transition">
          <ChevronLeft className="h-6 w-6 text-gray-700" />
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-800">Cart</h1>
        <button onClick={handleSelectAll} className="font-semibold text-blue-600">
          {selectedItems.length === cartDetails.length ? 'Deselect All' : 'Select All'}
        </button>
      </header>
      
      <p className="text-gray-600 mb-6">Select products to check out</p>
      
      <div className="space-y-4 mb-8">
        {cartDetails.map(item => (
          <div key={item.productId} className="bg-white rounded-2xl shadow-md p-4 flex items-center">
            <div onClick={() => handleSelect(item.productId)} className="cursor-pointer mr-4">
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                selectedItems.includes(item.productId) ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
              }`}>
                {selectedItems.includes(item.productId) && <Check className="h-4 w-4 text-white"/>}
              </div>
            </div>
            
            <img 
              src={item.images?.[0] || 'https://placehold.co/64x64/DBEAFE/1E40AF?text=Product'} 
              alt={item.name} 
              className="w-16 h-16 rounded-lg bg-gray-100 object-cover mr-4"
              onError={(e) => {
                e.currentTarget.src = 'https://placehold.co/64x64/DBEAFE/1E40AF?text=Product';
              }}
            />
            
            <div className="flex-grow">
              <h3 className="font-bold text-gray-800">{item.name}</h3>
              <div className="flex items-center my-1">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${
                    i < Math.round(item.rating || 0) ? 'text-yellow-400 fill-current' : 'text-gray-300'
                  }`} />
                ))}
              </div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-blue-600">${item.discountPrice || item.price}</span>
                {item.discountPrice && (
                  <span className="text-sm text-gray-400 line-through">${item.price}</span>
                )}
              </div>
            </div>
            
            <div className="text-right">
              <div className="flex items-center space-x-2 mb-2">
                <button 
                  onClick={() => onUpdateQuantity(item.productId, item.quantity - 1)}
                  className="p-1 rounded-full bg-gray-100 hover:bg-gray-200"
                  disabled={item.quantity <= 1}
                >
                  <Minus className="h-3 w-3"/>
                </button>
                <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                <button 
                  onClick={() => onUpdateQuantity(item.productId, item.quantity + 1)}
                  className="p-1 rounded-full bg-gray-100 hover:bg-gray-200"
                  disabled={item.quantity >= (item.stockQuantity || 1)}
                >
                  <Plus className="h-3 w-3"/>
                </button>
              </div>
              <button 
                onClick={() => onRemoveItem(item.productId)}
                className="text-red-500 text-sm hover:text-red-700"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedItems.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-sm p-4 shadow-t-lg border-t">
          <div className="max-w-4xl mx-auto">
            <div className="flex justify-between items-center mb-2 text-gray-600">
              <span>Subtotal</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mb-4 text-gray-600">
              <span>Delivery</span>
              <span>${deliveryFee.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mb-4 text-2xl font-bold text-gray-800">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>
            <button 
              onClick={onCheckout} 
              className="w-full bg-blue-600 text-white font-bold py-3 px-8 rounded-full hover:bg-blue-700 transition"
            >
              Checkout ({selectedItems.length} items)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// Payment Page Component
const PaymentPage = ({ onPaymentSuccess, onBack }: { onPaymentSuccess: () => void; onBack: () => void }) => {
  const [processing, setProcessing] = useState(false);

  const handlePayment = async () => {
    setProcessing(true);
    // Simulate payment processing
    setTimeout(() => {
      setProcessing(false);
      onPaymentSuccess();
    }, 2000);
  };

  return (
    <div className="min-h-screen w-full bg-blue-50 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="bg-blue-600 text-white p-8 sm:p-10 flex flex-col">
          <h2 className="text-3xl font-bold mb-2">Final Step</h2>
          <p className="text-blue-200 mb-8">Securely complete your purchase.</p>
          <div className="mt-auto">
            <p className="text-blue-200 text-sm">Powered by secure payment gateways including Flutterwave, Paystack, and Stripe.</p>
          </div>
        </div>
        <div className="p-8 sm:p-10">
          <header className="flex items-center mb-8">
            <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 transition mr-2">
              <ChevronLeft className="h-6 w-6 text-gray-700" />
            </button>
            <h1 className="text-2xl font-bold text-gray-800">Payment</h1>
          </header>
          
          <div className="text-center">
            <p className="text-gray-600 mb-6">Your payment gateway integration will be displayed here.</p>
            <p className="text-sm text-gray-500 mb-8">This will integrate with your existing multi-gateway payment system (Flutterwave, Paystack, Stripe, Bitcoin).</p>
            
            <button 
              onClick={handlePayment}
              disabled={processing}
              className="w-full bg-blue-500 text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-colors duration-300 disabled:bg-gray-400 flex items-center justify-center"
            >
              {processing ? (
                <>
                  <Loader className="h-5 w-5 animate-spin mr-2" />
                  Processing Payment...
                </>
              ) : (
                'Complete Payment'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Success Page Component
const SuccessPage = ({ onBack }: { onBack: () => void }) => (
  <div className="min-h-screen w-full bg-blue-50 flex items-center justify-center p-4">
    <div className="w-full max-w-md text-center bg-white rounded-2xl shadow-xl p-8 sm:p-10">
      <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-6"/>
      <h1 className="text-3xl font-bold text-gray-800 mb-2">Order Successful!</h1>
      <p className="text-gray-600 mb-4">Your order has been placed successfully and is being processed.</p>
      <div className="bg-gray-100 rounded-lg p-3 mb-6">
        <span className="text-sm text-gray-500">Order ID</span>
        <p className="font-mono text-gray-800">{Math.random().toString(36).substr(2, 9).toUpperCase()}</p>
      </div>
      <p className="text-xs text-gray-500 mb-8">You will receive an email confirmation shortly. You can track your order in the Track tab.</p>
      <button 
        onClick={onBack} 
        className="w-full bg-blue-500 text-white font-bold py-3 rounded-xl hover:bg-blue-600 transition-colors duration-300"
      >
        Continue Shopping
      </button>
    </div>
  </div>
);