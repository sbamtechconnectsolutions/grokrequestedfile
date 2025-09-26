//C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\phone-verification\page.tsx
'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Smartphone, AlertCircle, Loader, CheckCircle, RefreshCw, ChevronLeft } from 'lucide-react';

export default function PhoneVerificationStep() {
  const [otp, setOtp] = useState(Array(4).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [canResend, setCanResend] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Get phone from localStorage
  const phone = typeof window !== 'undefined' ? localStorage.getItem('tempPhone') || '' : '';
  const email = typeof window !== 'undefined' ? localStorage.getItem('tempEmail') || '' : '';

  // Check if we have necessary data - FIXED VERSION
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('lucacify-token');
      
      console.log('Phone verification - checking data:', { token: !!token, email, phone });
      
      // Give a short delay for localStorage to be properly set after navigation
      const checkDataTimer = setTimeout(() => {
        const currentToken = localStorage.getItem('lucacify-token');
        const currentEmail = localStorage.getItem('tempEmail');
        const currentPhone = localStorage.getItem('tempPhone');
        
        console.log('Phone verification - after delay:', { 
          token: !!currentToken, 
          email: currentEmail, 
          phone: currentPhone 
        });
        
        if (!currentToken && !currentEmail) {
          console.error('Missing token and email - redirecting to login');
          router.push('/auth/login');
          return;
        }
        
        if (!currentPhone && !currentEmail) {
          console.error('Missing phone and email - redirecting to create account');
          router.push('/onboarding/provider/create-account');
          return;
        }
        
        // If we have email but no token, something went wrong with email verification
        if (currentEmail && !currentToken) {
          console.error('Have email but no token - redirecting to confirm email');
          router.push('/onboarding/provider/confirm');
          return;
        }
        
        setIsLoading(false);
        setCountdown(30);
      }, 1000); // 1 second delay to allow localStorage to be set
      
      return () => clearTimeout(checkDataTimer);
    }
  }, [router]);

  // Countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
    } else if (countdown === 0 && !canResend) {
      setCanResend(true);
    }
    return () => clearTimeout(timer);
  }, [countdown, canResend]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d?$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    setError(''); // Clear error when user types

    if (value && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').slice(0, 4).split('');
    const newOtp = [...otp];
    pasted.forEach((val, i) => {
      if (i < 4 && /^\d$/.test(val)) newOtp[i] = val;
    });
    setOtp(newOtp);
    setError(''); // Clear error when user pastes
  };

  const handleVerifyPhoneOTP = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const code = otp.join('');
    if (code.length !== 4) {
      setError('Please enter the complete 4-digit verification code.');
      return;
    }

    setIsVerifying(true);
    setError('');
    setSuccessMessage('');

    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      const response = await fetch(`${apiUrl}/api/auth/verify-phone-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          phone: phone,
          otp: code 
        })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Update token if provided
        if (data.token) {
          localStorage.setItem('lucacify-token', data.token);
        }
        
        localStorage.removeItem('tempPhone');
        localStorage.removeItem('tempEmail');
        setSuccessMessage('Phone verified successfully! Redirecting...');
        
        setTimeout(() => {
          router.push('/onboarding/provider/account-created');
        }, 1500);
      } else {
        throw new Error(data.message || 'Invalid verification code. Please try again.');
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Invalid OTP. Please try again.';
      setError(errorMessage);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendPhoneOTP = async () => {
    setIsResending(true);
    setError('');
    setSuccessMessage('');
    setCanResend(false);

    try {
      const token = localStorage.getItem('lucacify-token');
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
      
      const response = await fetch(`${apiUrl}/api/auth/resend-phone-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ phone })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setSuccessMessage('Verification code sent to your phone!');
        setCountdown(60); // Start 60-second countdown
        // Clear OTP inputs
        setOtp(Array(4).fill(''));
        inputRefs.current[0]?.focus();
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        if (result.message?.includes('wait')) {
          setError(result.message);
          // Extract wait time if present and start countdown
          const waitMatch = result.message.match(/(\d+)/);
          if (waitMatch) {
            setCountdown(parseInt(waitMatch[1]) * 60);
          }
        } else {
          setError(result.message || 'Failed to resend verification code.');
          setCanResend(true);
        }
      }
    } catch (err) {
      console.error('Resend phone OTP error:', err);
      setError('Failed to resend verification code. Please try again.');
      setCanResend(true);
    } finally {
      setIsResending(false);
    }
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
  };

  const formatPhoneDisplay = (phoneNumber: string) => {
    // Format phone for display (mask middle digits)
    if (phoneNumber.length > 4) {
      return phoneNumber.slice(0, 4) + '****' + phoneNumber.slice(-3);
    }
    return phoneNumber;
  };

  // Show loading while checking data
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader className="animate-spin h-8 w-8 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading verification page...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm mb-8">
        <button 
          onClick={() => router.back()}
          className="p-2 bg-white/50 rounded-full shadow-md hover:bg-white transition"
        >
          <ChevronLeft className="h-6 w-6 text-gray-600" />
        </button>
      </div>

      <div className="w-full max-w-sm text-center">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">
          Verify Your Phone Number
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          We sent a 4-digit code to <span className="font-medium">{formatPhoneDisplay(phone)}</span>
        </p>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start space-x-2">
            <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-start space-x-2">
            <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-green-700 text-sm">{successMessage}</p>
          </div>
        )}

        <div className="flex justify-center space-x-2 mb-6" onPaste={handlePaste}>
          {otp.map((digit, i) => (
            <input
              key={i}
              ref={(el) => { inputRefs.current[i] = el }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              className="w-12 h-14 text-center text-2xl font-semibold bg-white/70 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 transition disabled:opacity-50"
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              disabled={isVerifying}
            />
          ))}
        </div>

        <button
          onClick={handleVerifyPhoneOTP}
          className="w-full bg-green-600 text-white font-bold py-3 rounded-full hover:bg-green-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed mb-4"
          disabled={isVerifying || otp.join('').length !== 4}
        >
          {isVerifying ? (
            <>
              <Loader className="animate-spin mr-2 inline" size={20} />
              Verifying...
            </>
          ) : (
            'Verify Phone Number'
          )}
        </button>

        {/* Resend Section */}
        <div className="text-center mb-6">
          <p className="text-sm text-gray-600 mb-2">
            Didn't receive the SMS code?
          </p>
          
          {canResend ? (
            <button
              onClick={handleResendPhoneOTP}
              disabled={isResending}
              className="text-green-600 hover:text-green-700 font-medium text-sm flex items-center justify-center mx-auto disabled:opacity-50"
            >
              {isResending ? (
                <>
                  <RefreshCw className="animate-spin mr-2" size={16} />
                  Sending SMS...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2" size={16} />
                  Resend SMS Code
                </>
              )}
            </button>
          ) : (
            <p className="text-sm text-gray-500">
              Resend SMS available in {formatCountdown(countdown)}
            </p>
          )}
        </div>

        {/* Help text */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-blue-800 text-sm">
            <strong>Note:</strong> SMS codes expire in 5 minutes and are limited to 3 attempts. 
            Make sure your phone can receive SMS messages.
          </p>
        </div>
      </div>

      <div className="flex-grow"></div>

      {/* Progress Bar at bottom */}
      <div className="w-full max-w-sm text-center mt-8">
        <p className="text-sm text-gray-500 mb-2">Step 3 of 11</p>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-green-600 h-2 rounded-full transition-all duration-300" style={{ width: '27%' }}></div>
        </div>
      </div>
    </div>
  );
}