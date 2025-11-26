import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sendForgotPasswordOTP } from '../../services/auth';
import { BookOpen, Mail, ArrowRight, AlertCircle, CheckCircle, Clock } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await sendForgotPasswordOTP(email);
      setMessage('OTP sent successfully! Check your email.');
      setTimeout(() => {
        navigate(`/reset-password?email=${encodeURIComponent(email)}`);
      }, 2000);
    } catch (err) {
      if (err.message.includes('Too many requests')) {
        setCooldown(120);
        const interval = setInterval(() => {
          setCooldown(prev => {
            if (prev <= 1) clearInterval(interval);
            return prev - 1;
          });
        }, 1000);
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 flex">
      {/* Left Side - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center p-12 text-white relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-20 left-20 w-72 h-72 bg-white opacity-5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-400 opacity-10 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 max-w-lg">
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-lg">
              <BookOpen className="text-blue-600" size={32} />
            </div>
            <div>
              <h1 className="text-3xl font-bold">NEC</h1>
              <p className="text-blue-200">GATE Preparation Portal</p>
            </div>
          </div>
          
          <h2 className="text-4xl font-bold mb-6">
            Don't Worry, We've Got You Covered
          </h2>
          
          <p className="text-lg text-blue-100 mb-8">
            Resetting your password is quick and easy. We'll send you an OTP to verify your identity and help you get back to your GATE preparation.
          </p>
          
          <div className="bg-white bg-opacity-10 backdrop-blur-sm rounded-2xl p-6 border border-white border-opacity-20">
            <h3 className="font-semibold text-lg mb-4">How it works:</h3>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">1</span>
                </div>
                <p className="text-blue-100">Enter your registered email address</p>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">2</span>
                </div>
                <p className="text-blue-100">Receive OTP in your email inbox</p>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white bg-opacity-20 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-bold text-sm">3</span>
                </div>
                <p className="text-blue-100">Create a new secure password</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 lg:p-12">
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center space-x-3 mb-8">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center">
              <BookOpen className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">NEC Portal</h1>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Reset Password</h2>
            <p className="text-gray-600">Enter your registered email to receive an OTP</p>
          </div>

          {message && (
            <div className="bg-green-50 border-l-4 border-green-500 text-green-700 px-4 py-3 rounded-lg mb-6 flex items-start">
              <CheckCircle className="text-green-500 mr-3 flex-shrink-0" size={20} />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 px-4 py-3 rounded-lg mb-6 flex items-start">
              <AlertCircle className="text-red-500 mr-3 flex-shrink-0" size={20} />
              <span>{error}</span>
            </div>
          )}

          {cooldown > 0 && (
            <div className="bg-yellow-50 border-l-4 border-yellow-500 text-yellow-700 px-4 py-3 rounded-lg mb-6 flex items-start">
              <Clock className="text-yellow-500 mr-3 flex-shrink-0" size={20} />
              <div>
                <p className="font-semibold">Rate limit reached</p>
                <p className="text-sm">Please wait {cooldown} seconds before trying again</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="text-gray-400" size={20} />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none disabled:bg-gray-100 disabled:cursor-not-allowed"
                  placeholder="Enter your registered email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={cooldown > 0}
                />
              </div>
              <p className="mt-2 text-xs text-gray-500">
                We'll send a 6-digit OTP to this email address
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || cooldown > 0}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3.5 px-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 focus:ring-4 focus:ring-blue-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span>Sending OTP...</span>
                </>
              ) : (
                <>
                  <span>Send OTP</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center space-y-3">
            <Link 
              to="/login" 
              className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center justify-center space-x-1"
            >
              <span>←</span>
              <span>Back to Login</span>
            </Link>
            
            <div className="text-xs text-gray-500">
              Remember your password? <Link to="/login" className="text-blue-600 hover:text-blue-700 font-medium">Sign in</Link>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Having trouble? Contact support at{' '}
              <a href="mailto:support@nec.edu.in" className="text-blue-600 hover:text-blue-700">
                support@nec.edu.in
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;