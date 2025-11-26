import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Users, Award, TrendingUp, Mail, Phone } from 'lucide-react';

export default function HomePage() {
  const navigate = useNavigate();

  const handleLoginClick = () => {
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-xl">
                NEC
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">National Engineering College</h1>
                <p className="text-sm text-gray-600">GATE Preparation Portal</p>
              </div>
            </div>
            
            <button 
              onClick={handleLoginClick}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              Login
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-grow">
        <section className="bg-gradient-to-r from-blue-600 to-blue-800 text-white py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Excel in GATE with NEC
            </h2>
            <p className="text-xl md:text-2xl text-blue-100">
              Comprehensive preparation platform for aspiring engineers
            </p>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h3 className="text-3xl font-bold text-center text-gray-900 mb-12">
              Why Choose NEC GATE Portal?
            </h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="text-center p-6 rounded-lg hover:shadow-lg transition">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="text-blue-600" size={32} />
                </div>
                <h4 className="text-xl font-semibold mb-2 text-gray-900">Comprehensive Study Material</h4>
                <p className="text-gray-600">Access curated content covering all GATE subjects</p>
              </div>

              <div className="text-center p-6 rounded-lg hover:shadow-lg transition">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Users className="text-green-600" size={32} />
                </div>
                <h4 className="text-xl font-semibold mb-2 text-gray-900">Expert Faculty</h4>
                <p className="text-gray-600">Learn from experienced NEC professors</p>
              </div>

              <div className="text-center p-6 rounded-lg hover:shadow-lg transition">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Award className="text-purple-600" size={32} />
                </div>
                <h4 className="text-xl font-semibold mb-2 text-gray-900">Mock Tests</h4>
                <p className="text-gray-600">Practice with GATE pattern mock exams</p>
              </div>

              <div className="text-center p-6 rounded-lg hover:shadow-lg transition">
                <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="text-orange-600" size={32} />
                </div>
                <h4 className="text-xl font-semibold mb-2 text-gray-900">Track Progress</h4>
                <p className="text-gray-600">Monitor your performance with detailed analytics</p>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-16 bg-gray-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-4xl font-bold text-blue-600 mb-2">-</div>
                <div className="text-gray-700 text-lg">Students Enrolled</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-blue-600 mb-2">-</div>
                <div className="text-gray-700 text-lg">Expert Faculties</div>
              </div>
              <div>
                <div className="text-4xl font-bold text-blue-600 mb-2">-</div>
                <div className="text-gray-700 text-lg">Success Rate</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Technical Support */}
            <div>
              <h4 className="text-lg font-semibold mb-4">For Technical Support</h4>
              <p className="text-gray-300 mb-1"></p>
              <p className="text-gray-300 mb-1"></p>
              <p className="text-gray-300 mb-1">Email: </p>
              <p className="text-gray-300">Ph: </p>
            </div>

            {/* Info */}
            <div>
              <h4 className="text-lg font-semibold mb-4 text-blue-400">Info</h4>
              <a href="https://nec.edu.in" className="text-gray-300 hover:text-blue-400 transition">
                NEC WEBSITE
              </a>
            </div>

            {/* Contact Us */}
            <div>
              <h4 className="text-lg font-semibold mb-4 text-blue-400">Contact Us</h4>
              <p className="text-gray-300 mb-3">
                National Engineering College, K.R. Nagar,<br />
                Kovilpatti - 628503. Thoothukudi District,<br />
                Tamilnadu
              </p>
              <div className="space-y-2 text-gray-300">
                <div className="flex items-center space-x-2">
                  <Phone size={16} />
                  <span>04632 – 222 502 93859 76674, 93859 76684</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Mail size={16} />
                  <a href="mailto:principal@nec.edu.in" className="hover:text-blue-400 transition">
                    principal@nec.edu.in
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-700 mt-8 pt-6 text-center text-gray-400">
            <p>Powered by NEC</p>
          </div>
        </div>
      </footer>
    </div>
  );
}