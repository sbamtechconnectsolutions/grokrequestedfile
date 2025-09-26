// Navbar.tsx - Updated with Center Logo
'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import RoleSelectModal from '@/components/modals/RoleSelectModal';

export default function Navbar() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  
  const hideAuthButtons = pathname?.startsWith('/onboarding') || pathname?.startsWith('/auth');

  // Close mobile menu when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    }

    if (isMobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isMobileMenuOpen]);

  return (
    <header className="sticky top-0 z-50 bg-white shadow-md">
      <nav className="container flex items-center justify-between px-4 sm:px-6 py-4">
        {/* Placeholder for mobile balance - Left side */}
        <div className="w-16 sm:hidden"></div>

        {/* Logo - Centered */}
        <div className="flex-1 flex justify-center sm:flex-none sm:justify-start">
          <Link href="/">
            <Image
              src="/center logo.png"
              alt="Lucacify"
              width={160}
              height={64}
              className="animate-logo-zoom sm:w-[180px] sm:h-[72px] object-contain"
            />
          </Link>
        </div>
        
        {/* Desktop Auth Buttons */}
        {!hideAuthButtons && (
          <div className="hidden sm:flex sm:items-center sm:space-x-4">
            <Link
              href="/auth/login"
              className="text-gray-600 hover:text-blue-600 font-medium transition"
            >
              Login
            </Link>
            <button
              className="bg-blue-600 text-white px-4 py-2 rounded-full hover:bg-blue-700 font-medium transition"
              onClick={() => setIsModalOpen(true)}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Mobile Menu Button - Right side */}
        {!hideAuthButtons && (
          <div className="flex items-center sm:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex items-center space-x-2 text-gray-600 hover:text-blue-600 transition"
              aria-label="Toggle mobile menu"
            >
              <div className="w-5 h-5 flex flex-col justify-between">
                <span className={`block h-0.5 bg-current transition-transform ${isMobileMenuOpen ? 'rotate-45 translate-y-2' : ''}`}></span>
                <span className={`block h-0.5 bg-current transition-opacity ${isMobileMenuOpen ? 'opacity-0' : ''}`}></span>
                <span className={`block h-0.5 bg-current transition-transform ${isMobileMenuOpen ? '-rotate-45 -translate-y-2' : ''}`}></span>
              </div>
              <span className="text-sm font-medium">Menu</span>
            </button>
          </div>
        )}
      </nav>

      {/* Mobile Menu Dropdown */}
      {!hideAuthButtons && isMobileMenuOpen && (
        <div ref={mobileMenuRef} className="sm:hidden bg-white border-t shadow-lg">
          <div className="px-4 py-3 space-y-3">
            <Link
              href="/auth/login"
              className="block w-full text-center bg-blue-600 text-white px-4 py-2 rounded-full hover:bg-blue-700 font-medium transition"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              Login
            </Link>
            <button
              className="block w-full bg-blue-600 text-white px-4 py-2 rounded-full hover:bg-blue-700 font-medium transition"
              onClick={() => {
                setIsModalOpen(true);
                setIsMobileMenuOpen(false);
              }}
            >
              Create Account
            </button>
          </div>
        </div>
      )}

      {isModalOpen && <RoleSelectModal onClose={() => setIsModalOpen(false)} />}
    </header>
  );
}