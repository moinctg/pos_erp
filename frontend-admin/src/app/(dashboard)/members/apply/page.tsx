'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useMutation } from '@tanstack/react-query'
import { membersAPI } from '@/lib/api'
import { toast } from 'sonner'
import { Printer, Camera, Download, ArrowLeft, Plus, X, QrCode } from 'lucide-react'
import QRCode from 'qrcode.react'

interface Nominee {
  name: string; relation: string; father_name: string; mother_name: string
  mobile: string; date_of_birth: string; photo: string
}

export default function MemberApplicationPage() {
  const router = useRouter()
  const photoRef = useRef<HTMLInputElement>(null)
  const nomineePhotoRef = useRef<HTMLInputElement>(null)
  const printRef = useRef<HTMLDivElement>(null)

  const [appNo, setAppNo] = useState('APP-' + Date.now().toString(36).toUpperCase())
  const [photo, setPhoto] = useState<string>('')
  const [nominees, setNominees] = useState<Nominee[]>([])
  const [activeNominee, setActiveNominee] = useState<number | null>(null)
  const [form, setForm] = useState({
    full_name: '', father_name: '', mother_name: '', spouse_name: '',
    nid_number: '', birth_certificate: '', date_of_birth: '', age: '',
    blood_group: '', religion: '', marital_status: '', gender: 'male',
    occupation: '', profession_details: '', annual_income: '',
    mobile: '', email: '', nationality: 'Bangladeshi',
    present_village: '', present_post: '', present_thana: '', present_district: '',
    permanent_village: '', permanent_post: '', permanent_thana: '', permanent_district: '',
    monthly_contribution: 0,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => membersAPI.create(data),
    onSuccess: (res: any) => {
      toast.success('Member application submitted')
      router.push(`/members/${res.data.id}`)
    },
    onError: (err: any) => toast.error(err.response?.data?.detail || 'Failed'),
  })

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => setter(ev.target?.result as string)
    reader.readAsDataURL(file)
  }

  const addNominee = () => {
    if (nominees.length >= 3) { toast.error('Maximum 3 nominees'); return }
    setNominees([...nominees, { name: '', relation: '', father_name: '', mother_name: '', mobile: '', date_of_birth: '', photo: '' }])
    setActiveNominee(nominees.length)
  }

  const updateNominee = (idx: number, field: string, value: string) => {
    const updated = [...nominees]
    updated[idx] = { ...updated[idx], [field]: value }
    setNominees(updated)
  }

  const removeNominee = (idx: number) => {
    setNominees(nominees.filter((_, i) => i !== idx))
    setActiveNominee(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate({
      full_name: form.full_name, phone: form.mobile, email: form.email,
      nid_number: form.nid_number, date_of_birth: form.date_of_birth || undefined,
      gender: form.gender, occupation: form.occupation,
      present_address: `${form.present_village}, ${form.present_post}, ${form.present_thana}, ${form.present_district}`,
      permanent_address: `${form.permanent_village}, ${form.permanent_post}, ${form.permanent_thana}, ${form.permanent_district}`,
      division: form.present_district, district: form.present_district,
      monthly_contribution: form.monthly_contribution,
    })
  }

  const handlePrint = () => {
    const content = printRef.current
    if (!content) return
    const win = window.open('', '_blank')
    if (!win) return
    win.document.write(`<html><head><title>Member Application - ${appNo}</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #000; padding: 20px; }
        table { width: 100%; border-collapse: collapse; margin: 8px 0; }
        td, th { border: 1px solid #333; padding: 6px 8px; text-align: left; font-size: 11px; }
        .no-border td { border: none; }
        .header { text-align: center; margin-bottom: 16px; }
        .header h1 { font-size: 20px; margin: 4px 0; }
        .header h2 { font-size: 16px; margin: 4px 0; }
        .header p { font-size: 11px; color: #555; }
        .section-title { font-size: 13px; font-weight: bold; background: #f0f0f0; padding: 6px 10px; margin: 12px 0 6px; border: 1px solid #333; }
        .photo-cell { width: 100px; height: 120px; border: 1px solid #333; text-align: center; vertical-align: middle; }
        .photo-cell img { width: 90px; height: 110px; object-fit: cover; }
        .signature-area { height: 50px; border-bottom: 1px solid #333; margin-top: 20px; }
        .declaration { border: 1px solid #333; padding: 10px; margin: 12px 0; font-style: italic; }
        .receipt { border: 2px dashed #333; padding: 12px; margin-top: 24px; page-break-inside: avoid; }
        .receipt h3 { text-align: center; margin: 0 0 8px; }
        @media print { body { padding: 0; } }
        .label { color: #555; font-size: 10px; }
      </style></head><body>${content.innerHTML}</body></html>`)
    win.document.close()
    setTimeout(() => { win.print() }, 500)
  }

  const handleDownload = () => {
    const content = printRef.current
    if (!content) return
    const blob = new Blob([`<html><head><title>Member Application - ${appNo}</title>
      <style>
        @page { size: A4; margin: 15mm; }
        body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #000; padding: 20px; }
        table { width: 100%; border-collapse: collapse; margin: 8px 0; }
        td, th { border: 1px solid #333; padding: 6px 8px; text-align: left; font-size: 11px; }
        .header { text-align: center; margin-bottom: 16px; }
        .header h1 { font-size: 20px; margin: 4px 0; }
        .header h2 { font-size: 16px; margin: 4px 0; }
        .header p { font-size: 11px; color: #555; }
        .section-title { font-size: 13px; font-weight: bold; background: #f0f0f0; padding: 6px 10px; margin: 12px 0 6px; border: 1px solid #333; }
        .photo-cell { width: 100px; height: 120px; border: 1px solid #333; text-align: center; vertical-align: middle; }
        .photo-cell img { width: 90px; height: 110px; object-fit: cover; }
        .signature-area { height: 50px; border-bottom: 1px solid #333; margin-top: 20px; }
        .declaration { border: 1px solid #333; padding: 10px; margin: 12px 0; font-style: italic; }
        .receipt { border: 2px dashed #333; padding: 12px; margin-top: 24px; page-break-inside: avoid; }
        .receipt h3 { text-align: center; margin: 0 0 8px; }
        @media print { body { padding: 0; } }
        .label { color: #555; font-size: 10px; }
      </style></head><body>${content.innerHTML}</body></html>`], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `Member_Application_${appNo}.html`
    a.click(); URL.revokeObjectURL(url)
  }

  const today = new Date().toLocaleDateString('en-BD', { year: 'numeric', month: 'long', day: 'numeric' })

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg"><ArrowLeft className="w-5 h-5" /></button>
          <h1 className="text-2xl font-bold text-gray-900">Member Application Form</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">
            <Printer className="w-4 h-4" /> Print
          </button>
          <button onClick={handleDownload} className="flex items-center gap-1.5 px-3 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">
            <Download className="w-4 h-4" /> Download
          </button>
          <button onClick={handleSubmit} disabled={createMutation.isPending}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
            {createMutation.isPending ? 'Submitting...' : 'Submit Application'}
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div ref={printRef} className="bg-white border rounded-xl p-8 md:p-12 space-y-6 shadow-sm" style={{ minHeight: '297mm' }}>
          {/* Header */}
          <div className="text-center border-b-2 border-gray-800 pb-6">
            <div className="flex items-center justify-center gap-4 mb-2">
              <Image src="/logo.png" alt="Logo" width={60} height={60} className="object-contain"
                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">POS Cooperative Society Ltd.</h1>
                <p className="text-sm text-gray-500">123 Main Street, Dhaka - 1205, Bangladesh</p>
                <p className="text-xs text-gray-400">Phone: +880-2-1234567 | Email: info@poscoop.com</p>
              </div>
            </div>
            <h2 className="text-lg font-bold text-gray-800 mt-2 border-t border-gray-300 pt-2">
              Member Application Form / সদস্য আবেদন পত্র
            </h2>
          </div>

          {/* App No & Date */}
          <div className="flex justify-between items-center text-sm">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Application No:</span>
              <span className="font-mono bg-gray-100 px-3 py-1 rounded">{appNo}</span>
            </div>
            <div><span className="font-semibold">Date:</span> {today}</div>
          </div>

          {/* Personal Info + Photo */}
          <div className="flex gap-6">
            <table className="flex-1 border">
              <thead><tr><th colSpan={2} className="section-title !border-0 !p-2 !bg-gray-100">Personal Information / ব্যক্তিগত তথ্য</th></tr></thead>
              <tbody>
                {[
                  ['Full Name / সম্পূর্ণ নাম', 'full_name', 'text'],
                  ["Father's Name / পিতার নাম", 'father_name', 'text'],
                  ["Mother's Name / মাতার নাম", 'mother_name', 'text'],
                  ["Spouse's Name / স্বামী/স্ত্রীর নাম", 'spouse_name', 'text'],
                  ['NID Number / জাতীয় পরিচয়পত্র নং', 'nid_number', 'text'],
                  ['Birth Certificate / জন্ম নিবন্ধন', 'birth_certificate', 'text'],
                  ['Date of Birth / জন্ম তারিখ', 'date_of_birth', 'date'],
                  ['Age / বয়স', 'age', 'number'],
                  ['Blood Group / রক্তের গ্রুপ', 'blood_group', 'select', ['A+','A-','B+','B-','AB+','AB-','O+','O-']],
                  ['Religion / ধর্ম', 'religion', 'select', ['Islam','Hinduism','Buddhism','Christianity','Other']],
                  ['Marital Status / বৈবাহিক অবস্থা', 'marital_status', 'select', ['Married','Unmarried','Divorced','Widowed']],
                  ['Gender / লিঙ্গ', 'gender', 'select', ['Male','Female','Other']],
                  ['Occupation / পেশা', 'occupation', 'text'],
                  ['Profession Details / পেশার বিবরণ', 'profession_details', 'text'],
                  ['Annual Income / বার্ষিক আয়', 'annual_income', 'text'],
                  ['Mobile / মোবাইল', 'mobile', 'tel'],
                  ['Email / ইমেইল', 'email', 'email'],
                  ['Nationality / জাতীয়তা', 'nationality', 'text'],
                ].map(([label, field, type, options]) => (
                  <tr key={field as string}>
                    <td className="w-1/2 text-xs font-medium text-gray-600">{label}</td>
                    <td className="w-1/2">
                      {type === 'select' ? (
                        <select value={(form as any)[field as string]} onChange={e => setForm({...form, [field as string]: e.target.value})}
                          className="w-full border-0 bg-transparent text-sm outline-none focus:ring-0 p-0">
                          <option value="">-- Select --</option>
                          {(options as string[])?.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      ) : (
                        <input type={type as string} value={(form as any)[field as string]} onChange={e => setForm({...form, [field as string]: e.target.value})}
                          className="w-full border-0 bg-transparent text-sm outline-none focus:ring-0 p-0" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="shrink-0 flex flex-col items-center gap-2">
              <div className="w-28 h-32 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center overflow-hidden bg-gray-50"
                onClick={() => photoRef.current?.click()}>
                {photo ? (
                  <img src={photo} alt="Applicant" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-gray-400"><Camera className="w-8 h-8 mx-auto mb-1" /><span className="text-xs">Photo</span></div>
                )}
              </div>
              <input ref={photoRef} type="file" accept="image/*" className="hidden" onChange={e => handlePhotoUpload(e, setPhoto)} />
              <span className="text-[10px] text-gray-400">Applicant Photo</span>
            </div>
          </div>

          {/* Present Address */}
          <div>
            <div className="section-title bg-gray-100 px-3 py-1.5 text-sm font-bold border">Present Address / বর্তমান ঠিকানা</div>
            <table className="border mt-1">
              <tbody>
                {[['Village/Area / গ্রাম/এলাকা', 'present_village'], ['Post Office / ডাকঘর', 'present_post'],
                  ['Thana/Upazila / থানা/উপজেলা', 'present_thana'], ['District / জেলা', 'present_district'],
                ].map(([label, field]) => (
                  <tr key={field as string}>
                    <td className="w-1/3 text-xs font-medium text-gray-600">{label}</td>
                    <td><input type="text" value={(form as any)[field as string]} onChange={e => setForm({...form, [field as string]: e.target.value})}
                      className="w-full border-0 bg-transparent text-sm outline-none focus:ring-0 p-0" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Permanent Address */}
          <div>
            <div className="section-title bg-gray-100 px-3 py-1.5 text-sm font-bold border">Permanent Address / স্থায়ী ঠিকানা</div>
            <table className="border mt-1">
              <tbody>
                {[['Village/Area / গ্রাম/এলাকা', 'permanent_village'], ['Post Office / ডাকঘর', 'permanent_post'],
                  ['Thana/Upazila / থানা/উপজেলা', 'permanent_thana'], ['District / জেলা', 'permanent_district'],
                ].map(([label, field]) => (
                  <tr key={field as string}>
                    <td className="w-1/3 text-xs font-medium text-gray-600">{label}</td>
                    <td><input type="text" value={(form as any)[field as string]} onChange={e => setForm({...form, [field as string]: e.target.value})}
                      className="w-full border-0 bg-transparent text-sm outline-none focus:ring-0 p-0" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Nominee Information */}
          <div>
            <div className="flex items-center justify-between">
              <div className="section-title bg-gray-100 px-3 py-1.5 text-sm font-bold border flex-1">
                Nominee Information / মনোনীত ব্যক্তির তথ্য
              </div>
              <button type="button" onClick={addNominee} className="ml-2 p-1.5 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200">
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {nominees.length === 0 && (
              <p className="text-sm text-gray-400 py-4 text-center">No nominees added. Click + to add a nominee.</p>
            )}

            <div className="space-y-4 mt-2">
              {nominees.map((nom, idx) => (
                <div key={idx} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold">Nominee #{idx + 1}</span>
                    <button type="button" onClick={() => removeNominee(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex gap-4">
                    <div className="space-y-2 flex-1">
                      {[['Name / নাম', 'name'], ['Relation / সম্পর্ক', 'relation'],
                        ["Father's Name / পিতার নাম", 'father_name'], ["Mother's Name / মাতার নাম", 'mother_name'],
                        ['Mobile / মোবাইল', 'mobile'], ['Date of Birth / জন্ম তারিখ', 'date_of_birth'],
                      ].map(([label, field]) => (
                        <div key={field as string} className="flex items-center gap-2">
                          <span className="text-xs text-gray-600 w-40 shrink-0">{label}</span>
                          <input type={field === 'date_of_birth' ? 'date' : 'text'} value={(nom as any)[field as string]}
                            onChange={e => updateNominee(idx, field as string, e.target.value)}
                            className="flex-1 px-2 py-1 border rounded text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                      ))}
                    </div>
                    <div className="shrink-0 flex flex-col items-center gap-1">
                      <div className="w-20 h-24 border-2 border-dashed border-gray-300 rounded flex flex-col items-center justify-center overflow-hidden bg-gray-50 cursor-pointer"
                        onClick={() => nomineePhotoRef.current?.click()}>
                        {nom.photo ? (
                          <img src={nom.photo} alt="Nominee" className="w-full h-full object-cover" />
                        ) : (
                          <Camera className="w-6 h-6 text-gray-300" />
                        )}
                      </div>
                      <span className="text-[10px] text-gray-400">Photo</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <input ref={nomineePhotoRef} type="file" accept="image/*" className="hidden"
              onChange={e => { if (activeNominee !== null) handlePhotoUpload(e, (v) => updateNominee(activeNominee, 'photo', v)) }} />
          </div>

          {/* Monthly Contribution */}
          <div>
            <div className="section-title bg-gray-100 px-3 py-1.5 text-sm font-bold border">Contribution Information / অবদানের তথ্য</div>
            <table className="border mt-1">
              <tbody>
                <tr>
                  <td className="w-1/3 text-xs font-medium text-gray-600">Monthly Contribution / মাসিক অবদান (৳)</td>
                  <td><input type="number" value={form.monthly_contribution} onChange={e => setForm({...form, monthly_contribution: +e.target.value})}
                    className="w-full border-0 bg-transparent text-sm outline-none focus:ring-0 p-0" /></td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Declaration */}
          <div className="border p-4 rounded">
            <h3 className="font-bold text-sm mb-2">Declaration / ঘোষণা</h3>
            <p className="text-xs text-gray-700 leading-relaxed">
              I hereby declare that all the information provided above is true and correct to the best of my knowledge.
              I agree to abide by the rules and regulations of the cooperative society. I authorize the society to
              verify my information and background as needed.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              আমি hereby ঘোষণা করছি যে উপরে প্রদত্ত সমস্ত তথ্য আমার জ্ঞান অনুযায়ী সত্য এবং সঠিক।
              আমি সমবায় সমিতির নিয়ম ও প্রবিধান মেনে চলতে সম্মত। আমি সমিতিকে প্রয়োজন অনুসারে
              আমার তথ্য ও ব্যাকগ্রাউন্ড যাচাই করার অনুমতি দিচ্ছি।
            </p>
          </div>

          {/* Signatures */}
          <div className="grid grid-cols-2 gap-8 mt-4">
            <div>
              <p className="text-xs font-medium text-gray-600 mb-1">Applicant Signature / আবেদনকারীর স্বাক্ষর</p>
              <div className="signature-area border-b border-gray-400 h-12" />
              <p className="text-[10px] text-gray-400 mt-1">{form.full_name || '________________'}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-gray-600 mb-1">Authorized Signature / অনুমোদিত কর্মকর্তার স্বাক্ষর</p>
              <div className="signature-area border-b border-gray-400 h-12" />
              <p className="text-[10px] text-gray-400 mt-1">For POS Cooperative Society Ltd.</p>
            </div>
          </div>

          {/* QR & Date */}
          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-xs text-gray-400">
              <p>Application Date: {today}</p>
              <p>Form Version: 1.0</p>
            </div>
            <div className="flex flex-col items-center">
              <QRCode value={JSON.stringify({ appNo, name: form.full_name, phone: form.mobile, date: today })} size={64} />
              <span className="text-[9px] text-gray-400 mt-1">Scan to verify</span>
            </div>
          </div>

          {/* Receipt / Counterfoil */}
          <div className="receipt border-2 border-dashed border-gray-400 p-4 mt-6 rounded">
            <h3 className="text-sm font-bold text-center mb-3">Receipt / রশিদ (Counterfoil)</h3>
            <div className="grid grid-cols-2 gap-x-8 gap-y-1 text-xs">
              <div><span className="text-gray-500">Application No:</span> <span className="font-mono font-medium">{appNo}</span></div>
              <div><span className="text-gray-500">Date:</span> {today}</div>
              <div><span className="text-gray-500">Name:</span> {form.full_name || '________________'}</div>
              <div><span className="text-gray-500">Mobile:</span> {form.mobile || '________________'}</div>
              <div><span className="text-gray-500">Amount Paid:</span> ৳ ________</div>
              <div><span className="text-gray-500">Received By:</span> ________________</div>
            </div>
            <div className="flex justify-between items-center mt-3 pt-2 border-t">
              <span className="text-[10px] text-gray-400">Applicant Signature</span>
              <QRCode value={`REC-${appNo}`} size={40} />
              <span className="text-[10px] text-gray-400">Authorized Signature</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}
