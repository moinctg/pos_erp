'use client'

import Header from '@/components/Header'
import Footer from '@/components/Footer'
import SEOHead from '@/components/SEOHead'
import { Shield, Users, Truck, Star, Package, Award } from 'lucide-react'

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <SEOHead title="আমাদের সম্পর্কে" description="বারাকাহ ক্লাউড মার্ট সম্পর্কে জানুন — ন্যায্য মূল্যে উন্নত পণ্যের নির্ভরযোগ্য ঠিকানা" />
      <Header />
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
        <h1 className="text-3xl font-bold text-gray-900">আমাদের সম্পর্কে</h1>
        <div className="prose prose-gray max-w-none">
          <p className="text-lg text-gray-600 leading-relaxed">
            বারাকাহ কনজ্যুমার্স ক্লাউড মার্ট — ন্যায্য মূল্যে উন্নত পণ্য, ক্রয় করে হোন ধন্য।
            আমরা উন্নত মানের নিশ্চয়তা, ন্যায্য মূল্যে সেরা পণ্য, দ্রুত ডেলিভারি এবং বিশ্বস্ত কেনাকাটার নির্ভরযোগ্য ঠিকানা।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Shield, title: 'গুণগত মান', desc: '১০০% টেস্টেড প্রোডাক্ট, মান নিশ্চিত করা হয়' },
            { icon: Users, title: 'সদস্য সুবিধা', desc: 'সদস্যদের জন্য বিশেষ মূল্য, ক্যাশব্যাক ও প্রফিট শেয়ারিং' },
            { icon: Truck, title: 'দ্রুত ডেলিভারি', desc: 'চট্টগ্রামে একই দিনে ডেলিভারি, ফ্রি ৳১,০০০+ অর্ডারে' },
            { icon: Star, title: 'নিরাপদ পেমেন্ট', desc: 'bKash, Nagad, Rocket, SSLCommerz সহ নিরাপদ লেনদেন' },
            { icon: Package, title: 'বিস্তৃত পণ্য', desc: 'গ্রোসারি, সবজি, মাছ, মাংস, দুগ্ধ, হাউসহোল্ড সহ ১০০০+ পণ্য' },
            { icon: Award, title: 'বিশ্বস্ত সেবা', desc: 'গ্রাহক সন্তুষ্টি আমাদের প্রথম অগ্রাধিকার' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="bg-white rounded-xl border p-6 text-center hover:shadow-lg transition">
              <div className="w-12 h-12 bg-primary-50 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Icon className="w-6 h-6 text-primary-600" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
              <p className="text-sm text-gray-500">{desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">আমাদের মিশন</h2>
          <p className="text-gray-600 leading-relaxed">
            বারাকাহ ক্লাউড মার্টের লক্ষ্য হলো প্রতিটি ঘরে পৌঁছে দেওয়া মানসম্মত পণ্য ন্যায্যমূল্যে।
            আমরা বিশ্বাস করি ক্রেতা এবং বিক্রেতার মধ্যে সরাসরি সংযোগ স্থাপন করে মধ্যস্বত্বভোগী দূর করা সম্ভব,
            যার ফলে ক্রেতা পায় সেরা মূল্য এবং বিক্রেতা পায় ন্যায্য দাম।
          </p>
        </div>
      </div>
      <Footer />
    </div>
  )
}
