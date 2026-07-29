'use client'

import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/SEOHead'

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <SEOHead title="শর্তাবলী" description="বারাকাহ ক্লাউড মার্টের ব্যবহারের শর্তাবলী" />
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">শর্তাবলী</h1>
        <div className="bg-white rounded-xl border p-8 prose prose-gray max-w-none space-y-4">
          <p>বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট ব্যবহারের শর্তাবলী নিচে বর্ণিত হলো।</p>
          <h3 className="text-lg font-semibold">অর্ডার ও পেমেন্ট</h3>
          <p>অর্ডার কনফার্ম হওয়ার পর পেমেন্ট প্রক্রিয়া সম্পন্ন হয়। ক্যাশ অন ডেলিভারি শুধুমাত্র নির্দিষ্ট এলাকার জন্য প্রযোজ্য।</p>
          <h3 className="text-lg font-semibold">ডেলিভারি</h3>
          <p>ডেলিভারি সময় নির্ভর করে আপনার অবস্থানের উপর। আমরা নির্ধারিত সময়ের মধ্যে ডেলিভারি নিশ্চিত করার চেষ্টা করি।</p>
          <h3 className="text-lg font-semibold">রিফান্ড ও রিটার্ন</h3>
          <p>পণ্য হাতে পেয়ে ক্ষতিগ্রস্ত বা ভুল পণ্য পেলে ৭ দিনের মধ্যে রিটার্ন করতে পারবেন। ক্যাশব্যাক ও রিফান্ড নীতি শর্তসাপেক্ষ।</p>
          <h3 className="text-lg font-semibold">মেম্বারশিপ</h3>
          <p>মেম্বারশিপ ফি অ-ফেরতযোগ্য। মেম্বারশিপের সুবিধা ও শর্তাবলী সময়ে সময়ে পরিবর্তিত হতে পারে।</p>
          <h3 className="text-lg font-semibold">যোগাযোগ</h3>
          <p>যেকোনো অভিযোগ বা সমস্যায় info@barakahcloudmart.com অথবা +880 1894-657403 এ যোগাযোগ করুন।</p>
        </div>
      </div>
      <Footer />
    </div>
  )
}
