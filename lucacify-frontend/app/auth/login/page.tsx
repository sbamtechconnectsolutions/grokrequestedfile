'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { authApi, setStoredToken } from '@/lib/api'
import { toast } from 'react-hot-toast'
import Image from 'next/image'
import Link from 'next/link'
import RoleSelectModal from '@/components/modals/RoleSelectModal'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [loginAttempts, setLoginAttempts] = useState(0)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotError, setForgotError] = useState('')
  const [forgotSuccess, setForgotSuccess] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const router = useRouter()

  const handleSocialLogin = async (provider: 'google' | 'facebook' | 'apple') => {
    try {
      // Redirect to backend social login endpoint
      window.location.href = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/${provider}`
    } catch (error: any) {
      console.error(`${provider} login failed:`, error);
      toast.error(`Login with ${provider} failed: ${error.message}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const data = await authApi.login({ 
        email: email.trim(), 
        password 
      })
      
      
      // Store the token using our utility function
      setStoredToken(data.token)
      
      // Store user data if available
      if (data.user) {
        localStorage.setItem('userName', data.user.name || '')
        localStorage.setItem('userRole', data.user.role || 'user')
        localStorage.setItem('currentUserId', data.user.id || data.user._id || '')
      }

      // Redirect based on user role or to dashboard
      if (data.user?.role === 'vet') {
        router.push('/dashboard/vet')
      } else if (data.user?.role === 'service_provider') {
        router.push('/dashboard/provider')
      } else {
        router.push('/dashboard/user')
      }
    } catch (err: any) {
      setLoginAttempts((prev) => prev + 1)
      setError(err.message || 'Invalid email or password')
      if (loginAttempts + 1 >= 3) {
        setShowForgotPassword(true)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setForgotError('')
    setForgotSuccess('')
    setLoading(true)

    try {
      const data = await authApi.forgotPassword({ email: forgotEmail.trim() })
      setForgotSuccess('A password reset link has been sent to your email. Please check your inbox.')
    } catch (err: any) {
      setForgotError(err.message || 'Failed to send reset link. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      <div className="container mx-auto px-4 py-8 lg:py-16">
        <div className="flex items-center justify-center min-h-[calc(100vh-200px)]">
          <div className="w-full max-w-6xl">
            
            {/* Desktop Layout */}
            <div className="hidden lg:flex bg-white rounded-3xl shadow-2xl overflow-hidden">
            {/* Left Side - Welcome Content */}
            <div className="flex-1 bg-gradient-to-br from-blue-600 to-blue-800 px-6 py-10 sm:px-10 sm:py-14 flex flex-col items-center text-white relative overflow-hidden">
              {/* Logo - Always Top Centered */}
              <div className="mb-8 w-full flex justify-center">
                <Image
                  src="/white-logo.png"
                  alt="Lucacify Logo"
                  width={200}
                  height={80}
                  priority
                  unoptimized
                  className="object-contain w-auto h-20 sm:h-24"
                />
              </div>

              {/* Welcome Content */}
              <div className="relative z-10 text-center max-w-xl w-full">
                <h2 className="text-3xl sm:text-4xl font-bold mb-6">Welcome Back!</h2>
                <p className="text-lg sm:text-xl text-blue-100 mb-8 leading-relaxed">
                  Sign in to access your account and continue your journey with us. We're glad to have you back.
                </p>
                
                <div className="space-y-4 text-left max-w-sm mx-auto">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-blue-300 rounded-full"></div>
                    <span className="text-blue-100 text-sm sm:text-base">Secure login process</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-blue-300 rounded-full"></div>
                    <span className="text-blue-100 text-sm sm:text-base">Access your dashboard</span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 bg-blue-300 rounded-full"></div>
                    <span className="text-blue-100 text-sm sm:text-base">Continue where you left off</span>
                  </div>
                </div>
              </div>

              {/* Decorative elements */}
              <div className="absolute top-0 right-0 w-40 h-40 sm:w-64 sm:h-64 bg-blue-500 rounded-full opacity-10 transform translate-x-20 -translate-y-20 sm:translate-x-32 sm:-translate-y-32"></div>
              <div className="absolute bottom-0 left-0 w-32 h-32 sm:w-48 sm:h-48 bg-blue-400 rounded-full opacity-10 transform -translate-x-16 translate-y-16 sm:-translate-x-24 sm:translate-y-24"></div>
            </div>


              {/* Right Side - Form */}
              <div className="flex-1 p-12">
                <div className="max-w-md mx-auto">
                  <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
                    {showForgotPassword ? 'Reset Password' : 'Sign In'}
                  </h1>

                  {!showForgotPassword ? (
                    <form onSubmit={handleSubmit} className="space-y-6">
                      {/* Email */}
                      <div>
                        <label className="block text-gray-700 text-sm font-semibold mb-2">Email Address</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                            <Mail className="h-5 w-5 text-gray-400" />
                          </span>
                          <input
                            required
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value.trim())}
                            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                            placeholder="example@domain.com"
                            disabled={loading}
                          />
                        </div>
                      </div>

                      {/* Password */}
                      <div>
                        <label className="block text-gray-700 text-sm font-semibold mb-2">Password</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              className="focus:outline-none"
                              disabled={loading}
                            >
                              {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
                            </button>
                          </span>
                          <input
                            required
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                            placeholder="Enter your password"
                            disabled={loading}
                          />
                        </div>
                      </div>
                      {/* Add this after the Password div */}
                      {loginAttempts > 0 && loginAttempts < 3 && (
                        <p className="text-xs text-gray-500 text-right">
                          {loginAttempts === 1 ? "2 more attempts before password reset option appears" : 
                          "1 more attempt before password reset option appears"}
                        </p>
                      )}
                      
                      {/* Error Display */}
                      {error && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                          <p className="text-red-600 text-sm text-center">{error}</p>
                        </div>
                      )}

                      {/* Submit Button */}
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
                      >
                        {loading ? 'Signing in...' : 'Sign In'}
                      </button>

                      {/* Divider */}
                      <div className="relative">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-gray-300" />
                        </div>
                        <div className="relative flex justify-center text-sm">
                          <span className="px-4 bg-white text-gray-500">Or continue with</span>
                        </div>
                      </div>

                      {/* Social Logins */}
                      <div className="flex justify-center space-x-4">
                        <button
                          type="button"
                          className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                          onClick={() => handleSocialLogin('google')}
                        >
                          <img
                            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                            alt="Google"
                            className="h-5 w-5"
                          />
                        </button>
                        <button
                          type="button"
                          className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                          onClick={() => handleSocialLogin('facebook')}
                        >
                          <img
                            src="https://upload.wikimedia.org/wikipedia/commons/0/05/Facebook_Logo_%282019%29.png"
                            alt="Facebook"
                            className="h-5 w-5"
                          />
                        </button>
                        <button
                          type="button"
                          className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                          onClick={() => handleSocialLogin('apple')}
                        >
                          <img
                            src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg"
                            alt="Apple"
                            className="h-5 w-5"
                          />
                        </button>
                      </div>

                      <p className="text-center text-sm text-gray-600">
                        Don't have an account?{' '}
                        <button 
                          type="button"
                          onClick={() => setIsModalOpen(true)}
                          className="text-blue-600 hover:text-blue-700 font-semibold"
                        >
                          Sign up here
                        </button>
                      </p>
                    </form>
                  ) : (
                    <form onSubmit={handleForgotPassword} className="space-y-6">
                      <div>
                        <label className="block text-gray-700 text-sm font-semibold mb-2">Enter your registered email</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                            <Mail className="h-5 w-5 text-gray-400" />
                          </span>
                          <input
                            required
                            type="email"
                            value={forgotEmail}
                            onChange={(e) => setForgotEmail(e.target.value.trim())}
                            className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                            placeholder="example@domain.com"
                            disabled={loading}
                          />
                        </div>
                      </div>

                      {forgotError && (
                        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                          <p className="text-red-600 text-sm text-center">{forgotError}</p>
                        </div>
                      )}
                      {forgotSuccess && (
                        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                          <p className="text-green-600 text-sm text-center">{forgotSuccess}</p>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
                      >
                        {loading ? 'Sending...' : 'Send Reset Link'}
                      </button>

                      <p className="text-center text-sm text-gray-600">
                        <button
                          type="button"
                          onClick={() => setShowForgotPassword(false)}
                          className="text-blue-600 hover:text-blue-700 font-semibold"
                        >
                          Back to Sign In
                        </button>
                      </p>
                    </form>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile Layout */}
            <div className="lg:hidden">
              <div className="bg-white rounded-3xl shadow-2xl p-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
                  {showForgotPassword ? 'Reset Password' : 'Sign In'}
                </h1>

                {!showForgotPassword ? (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Email */}
                    <div>
                      <label className="block text-gray-700 text-sm font-semibold mb-2">Email Address</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                          <Mail className="h-5 w-5 text-gray-400" />
                        </span>
                        <input
                          required
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value.trim())}
                          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="example@domain.com"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* Password */}
                    <div>
                      <label className="block text-gray-700 text-sm font-semibold mb-2">Password</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="focus:outline-none"
                            disabled={loading}
                          >
                            {showPassword ? <EyeOff className="h-5 w-5 text-gray-400" /> : <Eye className="h-5 w-5 text-gray-400" />}
                          </button>
                        </span>
                        <input
                          required
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="Enter your password"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {/* Error Display */}
                    {error && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                        <p className="text-red-600 text-sm text-center">{error}</p>
                      </div>
                    )}

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Signing in...' : 'Sign In'}
                    </button>

                    {/* Divider */}
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300" />
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-4 bg-white text-gray-500">Or continue with</span>
                      </div>
                    </div>

                    {/* Social Logins */}
                    <div className="flex justify-center space-x-4">
                      <button
                        type="button"
                        className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                        onClick={() => handleSocialLogin('google')}
                      >
                        <img
                          src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                          alt="Google"
                          className="h-5 w-5"
                        />
                      </button>
                      <button
                        type="button"
                        className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                        onClick={() => handleSocialLogin('facebook')}
                      >
                        <img
                          src="https://upload.wikimedia.org/wikipedia/commons/0/05/Facebook_Logo_%282019%29.png"
                          alt="Facebook"
                          className="h-5 w-5"
                        />
                      </button>
                      <button
                        type="button"
                        className="p-3 bg-white border border-gray-300 shadow-sm rounded-xl hover:bg-gray-50 transition duration-200"
                        onClick={() => handleSocialLogin('apple')}
                      >
                        <img
                          src="https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg"
                          alt="Apple"
                          className="h-5 w-5"
                        />
                      </button>
                    </div>

                    <p className="text-center text-sm text-gray-600">
                      Don't have an account?{' '}
                      <button 
                        type="button"
                        onClick={() => setIsModalOpen(true)}
                        className="text-blue-600 hover:text-blue-700 font-semibold"
                      >
                        Sign up here
                      </button>
                    </p>
                  </form>
                ) : (
                  <form onSubmit={handleForgotPassword} className="space-y-6">
                    <div>
                      <label className="block text-gray-700 text-sm font-semibold mb-2">Enter your registered email</label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4">
                          <Mail className="h-5 w-5 text-gray-400" />
                        </span>
                        <input
                          required
                          type="email"
                          value={forgotEmail}
                          onChange={(e) => setForgotEmail(e.target.value.trim())}
                          className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-200"
                          placeholder="example@domain.com"
                          disabled={loading}
                        />
                      </div>
                    </div>

                    {forgotError && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                        <p className="text-red-600 text-sm text-center">{forgotError}</p>
                      </div>
                    )}
                    {forgotSuccess && (
                      <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                        <p className="text-green-600 text-sm text-center">{forgotSuccess}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition duration-200 disabled:bg-blue-400 disabled:cursor-not-allowed"
                    >
                      {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>

                    <p className="text-center text-sm text-gray-600">
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(false)}
                        className="text-blue-600 hover:text-blue-700 font-semibold"
                      >
                        Back to Sign In
                      </button>
                    </p>
                  </form>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
      
      {/* Role Select Modal */}
      {isModalOpen && <RoleSelectModal onClose={() => setIsModalOpen(false)} />}
    </div>
  )
}