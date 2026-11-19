import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-8 md:p-12">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-gray-900 dark:hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to App
        </Link>
        
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-6">Privacy Policy</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-8">Last updated: {new Date().toLocaleDateString()}</p>
        
        <div className="space-y-6 text-gray-600 dark:text-gray-300">
          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">1. Information We Collect</h2>
            <p>Our Email Automation Platform uses Google OAuth to connect to your Gmail account. When you authorize our application, we receive an OAuth refresh token. We do not store your Google account password.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">2. How We Use Your Information</h2>
            <p>We use the OAuth refresh token strictly to send emails on your behalf through the Gmail API, as requested by you when creating a campaign. We also store the email addresses and names of your recipients solely to facilitate the sending of your campaigns and track check-ins.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">3. Data Security</h2>
            <p>Your refresh tokens and campaign data are stored securely in our database. We implement industry-standard security measures to protect against unauthorized access to or alteration of your data.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">4. Data Sharing</h2>
            <p>We do not sell, trade, or otherwise transfer your personally identifiable information or email lists to outside parties. Your data is used exclusively for the operation of your email campaigns.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">5. Contact Us</h2>
            <p>If you have any questions about this Privacy Policy, please contact us at <a href="mailto:contact@qrcodeng.com" className="text-[#FFA45C] hover:underline">contact@qrcodeng.com</a>.</p>
          </section>
        </div>
      </div>
    </div>
  );
}