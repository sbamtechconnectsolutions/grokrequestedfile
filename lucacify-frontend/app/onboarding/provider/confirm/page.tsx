// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\confirm\page.tsx
'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, AlertCircle, Loader, CheckCircle, RefreshCw, ChevronLeft } from 'lucide-react';
import { authApi } from '@/lib/api';

export default function ConfirmEmailStep() {
  const [otp, setOtp] = useState(Array(6).fill(''));
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [canResend, setCanResend] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const router = useRouter();

  // Get email from localStorage or URL params
  const email = typeof window !== 'undefined' ? localStorage.getItem('tempEmail') || '' : '';

  // Check if email failed during registration
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const registrationStatus = localStorage.getItem('registrationEmailStatus');
      if (registrationStatus === 'failed') {
        setCanResend(true);
        setError('Email delivery failed during registration. Click "Resend Code" to try again.');
        localStorage.removeItem('registrationEmailStatus');
      } else {
        // Start countdown if email was sent successfully
        setCountdown(30);
      }
    }
  }, []);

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

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData.getData('text').slice(0, 6).split('');
    const newOtp = [...otp];
    pasted.forEach((val, i) => {
      if (i < 6 && /^\d$/.test(val)) newOtp[i] = val;
    });
    setOtp(newOtp);
    setError(''); // Clear error when user pastes
  };

  const handleVerifyOTP = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!email) {
      setError('Email not found. Please go back and create your account again.');
      return;
    }

    const code = otp.join('');
    if (code.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setIsVerifying(true);
    setError('');
    setSuccessMessage('');

    try {
      const response = await authApi.verifyOTP({ email, otp: code });
      
      if (response.token) {
        localStorage.setItem('lucacify-token', response.token);
        localStorage.removeItem('tempEmail');
        localStorage.removeItem('registrationEmailStatus');
        setSuccessMessage('Email verified successfully! Redirecting...');
        setTimeout(() => {
          router.push('/onboarding/provider/phone-verification');
        }, 1500);
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Invalid OTP. Please try again.';
      setError(errorMessage);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResendOTP = async () => {
    if (!email) {
      setError('Email not found. Please go back and create your account again.');
      return;
    }

    setIsResending(true);
    setError('');
    setSuccessMessage('');
    setCanResend(false);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });

      const result = await response.json();

      if (response.ok) {
        setSuccessMessage('Verification code sent successfully!');
        setCountdown(60); // Start 60-second countdown
        // Clear OTP inputs
        setOtp(Array(6).fill(''));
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
          setCanResend(true); // Allow immediate retry if there was an error
        }
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      setError('Failed to resend verification code. Please try again.');
      setCanResend(true); // Allow immediate retry if there was an error
    } finally {
      setIsResending(false);
    }
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}:${secs.toString().padStart(2, '0')}` : `${secs}s`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-pink-50 to-blue-100 flex flex-col items-center justify-center p-4">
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
          Confirm the code sent to your Email
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          We sent a 6-digit code to <span className="font-medium">{email}</span>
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
              className="w-12 h-14 text-center text-2xl font-semibold bg-white/70 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition disabled:opacity-50"
              value={digit}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKeyDown(i, e)}
              disabled={isVerifying}
            />
          ))}
        </div>

        <button
          onClick={handleVerifyOTP}
          className="w-full bg-blue-600 text-white font-bold py-3 rounded-full hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed mb-4"
          disabled={isVerifying || otp.join('').length !== 6}
        >
          {isVerifying ? (
            <>
              <Loader className="animate-spin mr-2 inline" size={20} />
              Verifying...
            </>
          ) : (
            'Verify & Continue'
          )}
        </button>

        {/* Resend Section */}
        <div className="text-center">
          <p className="text-sm text-gray-600 mb-2">
            Didn't receive the code?
          </p>
          
          {canResend ? (
            <button
              onClick={handleResendOTP}
              disabled={isResending}
              className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center justify-center mx-auto disabled:opacity-50"
            >
              {isResending ? (
                <>
                  <RefreshCw className="animate-spin mr-2" size={16} />
                  Sending...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2" size={16} />
                  Resend Code
                </>
              )}
            </button>
          ) : (
            <p className="text-sm text-gray-500">
              Resend available in {formatCountdown(countdown)}
            </p>
          )}
        </div>
      </div>

      <div className="flex-grow"></div>

      {/* Progress Bar at bottom */}
      <div className="w-full max-w-sm text-center mt-8">
        <p className="text-sm text-gray-500 mb-2">Step 2 of 11</p>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div className="bg-blue-600 h-2 rounded-full transition-all duration-300" style={{ width: '18%' }}></div>
        </div>
      </div>
    </div>
  );
}