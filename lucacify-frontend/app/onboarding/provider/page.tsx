// C:\LUCACIFY PROJECT\lucacify-frontend\app\onboarding\provider\page.tsx
'use client';
import React, { useState } from 'react';
import { 
  Wallet, PawPrint, Store, ArrowRight
} from 'lucide-react';
import ServiceProviderRegistrationFlow from './register/page';

// Service Provider Welcome/Marketing Page
const ServiceProviderWelcomePage = ({ onRegister }: { onRegister: () => void }) => (
  <div className="min-h-screen bg-white">
    <header className="p-6 flex justify-between items-center">
      <h1 className="text-2xl font-bold text-blue-600">Lucacify</h1>
      <div>
        <a href="/auth/login" className="text-gray-600 font-semibold mr-6 hover:text-blue-600 transition">Login</a>
        <button 
          onClick={onRegister} 
          className="bg-blue-600 text-white font-bold py-2 px-5 rounded-lg hover:bg-blue-700 transition"
        >
          Register Now
        </button>
      </div>
    </header>
    
    <main className="p-6 md:p-12">
      <div className="text-center max-w-4xl mx-auto">
        <h2 className="text-4xl md:text-6xl font-extrabold text-gray-800 mb-6">
          Join Lucacify as a Service Provider
        </h2>
        <p className="text-lg text-gray-600 mb-12">
          Offer your pet services, connect with owners, and grow your business. We provide the tools, you provide the care.
        </p>
      </div>
      
      <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
        <div className="bg-blue-50 p-8 rounded-2xl text-center shadow-lg border border-blue-100 hover:shadow-xl transition-shadow">
          <div className="w-16 h-16 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-6">
            <Wallet size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-3">Take Care of Pets and Earn Big</h3>
          <p className="text-gray-600">
            Offer services from our different options and get paid easily while doing what you love.
          </p>
        </div>
        
        <div className="bg-blue-50 p-8 rounded-2xl text-center shadow-lg border border-blue-100 hover:shadow-xl transition-shadow">
          <div className="w-16 h-16 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-6">
            <Store size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-3">Sell Pet Feeds and Products</h3>
          <p className="text-gray-600">
            Create a store and easily sell your pet feed and products directly to pet owners.
          </p>
        </div>
        
        <div className="bg-blue-50 p-8 rounded-2xl text-center shadow-lg border border-blue-100 hover:shadow-xl transition-shadow">
          <div className="w-16 h-16 bg-blue-500 text-white rounded-full flex items-center justify-center mx-auto mb-6">
            <PawPrint size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-800 mb-3">Become a Pet Vendor</h3>
          <p className="text-gray-600">
            Sell and help pets find their new homes through our trusted and secure platform.
          </p>
        </div>
      </div>
      
      <div className="text-center mt-16">
        <button 
          onClick={onRegister} 
          className="bg-blue-600 text-white font-bold py-4 px-12 rounded-xl text-lg hover:bg-blue-700 transition inline-flex items-center"
        >
          Register Now <ArrowRight className="ml-2" />
        </button>
      </div>
    </main>
  </div>
);

// Main component
export default function ServiceProviderOnboarding() {
  const [showRegistration, setShowRegistration] = useState(false);
  
  if (showRegistration) {
    return <ServiceProviderRegistrationFlow />;
  }
  
  return <ServiceProviderWelcomePage onRegister={() => setShowRegistration(true)} />;
}