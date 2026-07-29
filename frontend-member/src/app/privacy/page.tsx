'use client'

import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/SEOHead'

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <SEOHead title="প্রাইভেসি পলিসি" description="বারাকাহ ক্লাউড মার্টের প্রাইভেসি পলিসি" />
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">প্রাইভেসি পলিসি</h1>
        <div className="bg-white rounded-xl border p-8 prose prose-gray max-w-none space-y-4">
          <p>আমরা বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট আপনার ব্যক্তিগত তথ্যের গোপনীয়তা রক্ষায় প্রতিশ্রুতিবদ্ধ।</p>
          <h3 className="text-lg font-semibold">আমরা কী তথ্য সংগ্রহ করি?</h3>
          <ul className="list-disc pl-5 space-y-1 text-gray-600">
            <li>আপনার নাম, ফোন নম্বর, ইমেইল ঠিকানা</li>
            <li>ডেলিভারি ঠিকানা</li>
            <li>পেমেন্ট সংক্রান্ত তথ্য (নিরাপদ গেটওয়ের মাধ্যমে)</li>
            <li>ব্রাউজিং ও অর্ডার হিস্টরি</li>
          </ul>
          <h3 className="text-lg font-semibold">তথ্য ব্যবহার</h3>
          <p>আমরা আপনার তথ্য ব্যবহার করি অর্ডার প্রসেসিং, ডেলিভারি, এবং গ্রাহক সেবার উন্নতির জন্য। আপনার তথ্য তৃতীয় পক্ষের সাথে শেয়ার করা হয় না।</p>
          <h3 className="text-lg font-semibold">নিরাপত্তা</h3>
          <p>SSLCommerz এর মাধ্যমে নিরাপদ পেমেন্ট প্রক্রিয়া নিশ্চিত করা হয়।</p>
          <h3 className="text-lg font-semibold">যোগাযোগ</h3>
          <p>প্রাইভেসি সংক্রান্ত যেকোনো প্রশ্নে info@barakahcloudmart.com এ ইমেইল করুন।</p>
        </div>
      </div>
      <Footer />
    </div>
  )
}
