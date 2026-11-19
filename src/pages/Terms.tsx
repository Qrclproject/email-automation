import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function Terms() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 md:p-12">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to App
        </Link>
        
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Terms of Service</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">Last updated: {new Date().toLocaleDateString()}</p>
        
        <div className="space-y-6 text-gray-600 dark:text-gray-300">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">1. Acceptance of Terms</h2>
            <p>By accessing and using this Email Automation Platform, you accept and agree to be bound by the terms and provision of this agreement.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">2. Acceptable Use</h2>
            <p>You agree to use this service only for lawful purposes. You must not use this platform to send unsolicited spam, phishing emails, or any content that violates Google's Gmail API Terms of Service or applicable anti-spam laws (such as CAN-SPAM).</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">3. Account Responsibility</h2>
            <p>You are responsible for maintaining the confidentiality of your account and for all activities that occur under your account. You must immediately notify us of any unauthorized uses of your account.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">4. Service Limitations</h2>
            <p>We reserve the right to suspend or terminate your access to the service if you violate these terms or if your Google account access is revoked by Google due to policy violations.</p>
          </section>
          
          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">5. Contact</h2>
            <p>For any questions regarding these Terms, please contact <a href="mailto:contact@qrcodeng.com" className="text-[#FFA45C] hover:underline">contact@qrcodeng.com</a>.</p>
          </section>
        </div>
      </div>
    </div>
  );
}