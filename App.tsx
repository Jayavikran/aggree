import React, { useState } from 'react';
import { FullAgreementData, FormStep, DocumentUploads } from './types.ts';
import { Input } from './components/Input.tsx';
import { AgreementPreview } from './components/AgreementPreview.tsx';
import { CameraCapture } from './components/CameraCapture.tsx';
import { compressImage } from './utils/imageUtils.ts';

const initialData: FullAgreementData = {
  seller: { name: '', address: '', phone: '', email: '', idNumber: '' },
  buyer: { name: '', address: '', phone: '', email: '', idNumber: '' },
  car: {
    brandModel: '', variant: '', regNumber: '', engineNumber: '',
    chassisNumber: '', year: '', kmDriven: '', fuelType: 'Petrol',
    transmission: 'Manual', color: ''
  },
  agreement: {
    sellingPrice: 0, advancePaid: 0, balanceAmount: 0,
    paymentMode: 'Bank Transfer', agreementDate: new Date().toISOString().split('T')[0],
    deliveryDate: new Date().toISOString().split('T')[0]
  },
  docs: { carPhotos: [], rcBook: null, insurance: null, gpayScreenshot: null, sellerId: null, buyerId: null }
};

const App: React.FC = () => {
  const [step, setStep] = useState<FormStep>(FormStep.Parties);
  const [data, setData] = useState<FullAgreementData>(initialData);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const updateField = (category: keyof FullAgreementData, field: string, value: any) => {
    setData(prev => {
      const updatedCategory = { ...prev[category], [field]: value };
      
      if (category === 'agreement') {
        const currentPrice = field === 'sellingPrice' ? Number(value) : prev.agreement.sellingPrice;
        const currentAdvance = field === 'advancePaid' ? Number(value) : prev.agreement.advancePaid;
        
        let newBalance = prev.agreement.balanceAmount;
        if (field === 'sellingPrice' || field === 'advancePaid') {
          newBalance = currentPrice - currentAdvance;
        } else if (field === 'balanceAmount') {
          newBalance = Number(value);
        }

        return {
          ...prev,
          agreement: { 
            ...prev.agreement, 
            [field]: field === 'paymentMode' || field === 'agreementDate' || field === 'deliveryDate' ? value : Number(value), 
            balanceAmount: newBalance 
          }
        };
      }

      return {
        ...prev,
        [category]: updatedCategory
      };
    });
  };

  const handleCapture = async (base64: string) => {
    setIsProcessing(true);
    try {
      const compressed = await compressImage(base64);
      setData(prev => ({ 
        ...prev, 
        docs: { ...prev.docs, carPhotos: [...prev.docs.carPhotos, compressed] } 
      }));
    } catch (err) {
      console.error("Compression failed:", err);
      setData(prev => ({ 
        ...prev, 
        docs: { ...prev.docs, carPhotos: [...prev.docs.carPhotos, base64] } 
      }));
    } finally {
      setIsProcessing(false);
      setIsCameraOpen(false);
    }
  };

  const removePhoto = (index: number) => {
    setData(prev => ({
      ...prev,
      docs: {
        ...prev.docs,
        carPhotos: prev.docs.carPhotos.filter((_, i) => i !== index)
      }
    }));
  };

  const handleFileUpload = (field: keyof DocumentUploads, isMultiple: boolean = false) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    const fileArray = Array.from(files);

    if (isMultiple) {
      const readers = fileArray.map((file: File) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = async () => {
            const result = reader.result as string;
            try {
              const compressed = await compressImage(result);
              resolve(compressed);
            } catch {
              resolve(result);
            }
          };
          reader.readAsDataURL(file as Blob);
        });
      });
      Promise.all(readers).then(results => {
        setData(prev => {
          const currentDocs = prev.docs[field];
          const existing = Array.isArray(currentDocs) ? currentDocs : [];
          return {
            ...prev,
            docs: { ...prev.docs, [field]: [...existing, ...results] }
          };
        });
        setIsProcessing(false);
      });
    } else {
      const file = files[0];
      if (!file) {
        setIsProcessing(false);
        return;
      }
      const reader = new FileReader();
      reader.onload = async () => {
        const result = reader.result as string;
        try {
          const compressed = await compressImage(result);
          setData(prev => ({ ...prev, docs: { ...prev.docs, [field]: compressed } }));
        } catch {
          setData(prev => ({ ...prev, docs: { ...prev.docs, [field]: result } }));
        } finally {
          setIsProcessing(false);
        }
      };
      reader.readAsDataURL(file as Blob);
    }
  };

  const steps = [
    { label: 'Parties', icon: '👤' },
    { label: 'Vehicle', icon: '🚗' },
    { label: 'Payment', icon: '💰' },
    { label: 'Documents', icon: '📁' },
    { label: 'Preview', icon: '📄' }
  ];

  const next = () => setStep(s => Math.min(s + 1, FormStep.Preview));
  const prev = () => setStep(s => Math.max(s - 1, FormStep.Parties));
  const goToStep = (target: FormStep) => setStep(target);

  return (
    <div className="min-h-screen pb-12">
      {isCameraOpen && (
        <CameraCapture 
          onCapture={handleCapture} 
          onClose={() => setIsCameraOpen(false)} 
        />
      )}

      {isProcessing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
          <div className="bg-white p-6 rounded-2xl shadow-xl flex items-center gap-4 border border-gray-100">
            <div className="w-6 h-6 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <span className="font-semibold text-gray-700">Priya Cars: Optimizing images...</span>
          </div>
        </div>
      )}

      <header className="bg-white border-b border-gray-200 sticky top-0 z-10 no-print">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">P</div>
            <div>
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">Priya Cars</h1>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            {steps.map((s, idx) => (
              <React.Fragment key={s.label}>
                <div 
                  className={`flex flex-col items-center gap-1 cursor-pointer transition-all hover:scale-105 ${step >= idx ? 'text-red-600' : 'text-gray-400'}`}
                  onClick={() => goToStep(idx as FormStep)}
                >
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-bold ${step === idx ? 'bg-red-600 text-white border-red-600 shadow-md shadow-red-100' : step > idx ? 'bg-red-100 border-red-600' : 'border-gray-300'}`}>
                    {idx + 1}
                  </div>
                  <span className="text-[10px] uppercase font-bold">{s.label}</span>
                </div>
                {idx < steps.length - 1 && <div className={`w-8 h-0.5 mb-5 ${step > idx ? 'bg-red-600' : 'bg-gray-200'}`} />}
              </React.Fragment>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className={`col-span-1 lg:col-span-8 ${step === FormStep.Preview ? 'lg:col-span-12' : ''}`}>
            
            {step === FormStep.Parties && (
              <div className="space-y-8 animate-fadeIn">
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><span className="text-red-600">01</span> Seller Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Input label="Full Name" value={data.seller.name} onChange={e => updateField('seller', 'name', e.target.value)} required />
                    <Input label="Aadhar / ID Number" value={data.seller.idNumber} onChange={e => updateField('seller', 'idNumber', e.target.value)} required />
                    <Input label="Phone Number" value={data.seller.phone} onChange={e => updateField('seller', 'phone', e.target.value)} required />
                    <Input label="Email (Optional)" type="email" value={data.seller.email || ''} onChange={e => updateField('seller', 'email', e.target.value)} />
                    <div className="md:col-span-2">
                      <Input label="Residential Address" value={data.seller.address} onChange={e => updateField('seller', 'address', e.target.value)} required />
                    </div>
                  </div>
                </section>

                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2"><span className="text-red-600">02</span> Buyer Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Input label="Full Name" value={data.buyer.name} onChange={e => updateField('buyer', 'name', e.target.value)} required />
                    <Input label="Aadhar / ID Number" value={data.buyer.idNumber} onChange={e => updateField('buyer', 'idNumber', e.target.value)} required />
                    <Input label="Phone Number" value={data.buyer.phone} onChange={e => updateField('buyer', 'phone', e.target.value)} required />
                    <Input label="Email (Optional)" type="email" value={data.buyer.email || ''} onChange={e => updateField('buyer', 'email', e.target.value)} />
                    <div className="md:col-span-2">
                      <Input label="Residential Address" value={data.buyer.address} onChange={e => updateField('buyer', 'address', e.target.value)} required />
                    </div>
                  </div>
                </section>
              </div>
            )}

            {step === FormStep.Car && (
              <div className="animate-fadeIn">
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2"><span className="text-red-600">03</span> Vehicle Specifications</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Input label="Brand / Model" value={data.car.brandModel} onChange={e => updateField('car', 'brandModel', e.target.value)} required />
                    <Input label="Variant" value={data.car.variant} onChange={e => updateField('car', 'variant', e.target.value)} />
                    <Input label="Registration Number" value={data.car.regNumber} onChange={e => updateField('car', 'regNumber', e.target.value)} required />
                    <Input label="Year of Manufacture" value={data.car.year} onChange={e => updateField('car', 'year', e.target.value)} required />
                    <Input label="Engine Number" value={data.car.engineNumber} onChange={e => updateField('car', 'engineNumber', e.target.value)} required />
                    <Input label="Chassis Number" value={data.car.chassisNumber} onChange={e => updateField('car', 'chassisNumber', e.target.value)} required />
                    <Input label="Kilometers Driven" value={data.car.kmDriven} onChange={e => updateField('car', 'kmDriven', e.target.value)} required />
                    <Input label="Color" value={data.car.color} onChange={e => updateField('car', 'color', e.target.value)} required />
                    <Input label="Fuel Type" value={data.car.fuelType} options={['Petrol', 'Diesel', 'Electric', 'CNG', 'Hybrid']} onChange={e => updateField('car', 'fuelType', e.target.value)} />
                    <Input label="Transmission" value={data.car.transmission} options={['Manual', 'Automatic']} onChange={e => updateField('car', 'transmission', e.target.value)} />
                  </div>
                </section>
              </div>
            )}

            {step === FormStep.Agreement && (
              <div className="animate-fadeIn">
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2"><span className="text-red-600">04</span> Financials & Terms</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
                    <Input label="Selling Price (₹)" type="number" value={data.agreement.sellingPrice} onChange={e => updateField('agreement', 'sellingPrice', e.target.value)} required />
                    <Input label="Advance Paid (₹)" type="number" value={data.agreement.advancePaid} onChange={e => updateField('agreement', 'advancePaid', e.target.value)} required />
                    
                    <div className="md:col-span-2 mb-6">
                      <div className="bg-red-50 p-5 rounded-2xl border border-red-100 shadow-inner flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                          <p className="text-red-800 text-xs font-bold uppercase tracking-wider mb-1">Estimated Balance</p>
                          <p className="text-3xl font-black text-red-900">₹ {(data.agreement.sellingPrice - data.agreement.advancePaid).toLocaleString()}</p>
                        </div>
                        <div className="flex-1 max-w-xs">
                          <label className="text-[10px] font-black text-red-700 uppercase mb-1 block">Override Balance Amount (₹)</label>
                          <input 
                            type="number"
                            value={data.agreement.balanceAmount}
                            onChange={e => updateField('agreement', 'balanceAmount', e.target.value)}
                            className="w-full bg-white border-2 border-red-200 rounded-xl px-4 py-2 font-bold text-red-900 focus:ring-4 focus:ring-red-100 outline-none transition-all"
                          />
                          <p className="text-[10px] text-red-600 mt-1 italic">Manual adjustment allowed for taxes/fees.</p>
                        </div>
                      </div>
                    </div>

                    <Input label="Payment Mode" value={data.agreement.paymentMode} options={['Bank Transfer', 'GPay', 'Cash', 'Cheque', 'Other']} onChange={e => updateField('agreement', 'paymentMode', e.target.value)} />
                    <Input label="Agreement Date" type="date" value={data.agreement.agreementDate} onChange={e => updateField('agreement', 'agreementDate', e.target.value)} required />
                    <Input label="Delivery Date" type="date" value={data.agreement.deliveryDate} onChange={e => updateField('agreement', 'deliveryDate', e.target.value)} required />
                  </div>
                </section>
              </div>
            )}

            {step === FormStep.Uploads && (
              <div className="space-y-6 animate-fadeIn">
                <section className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                  <h3 className="text-lg font-bold mb-6 flex items-center gap-2"><span className="text-red-600">05</span> Verification Documents</h3>
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-semibold text-gray-700">Car Photos</label>
                        <button 
                          onClick={() => setIsCameraOpen(true)}
                          className="flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 px-3 py-1.5 rounded-full transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                          Open Camera
                        </button>
                      </div>
                      <input type="file" multiple accept="image/*" onChange={handleFileUpload('carPhotos', true)} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 cursor-pointer" />
                      <div className="flex gap-2 mt-3 overflow-x-auto pb-2">
                        {data.docs.carPhotos.map((url, i) => (
                          <div key={i} className="relative group flex-shrink-0">
                            <img src={url} className="w-20 h-20 object-cover rounded-lg border shadow-sm" alt={`Car ${i}`} />
                            <button 
                              onClick={() => removePhoto(i)}
                              className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm"
                            >
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">RC Book Copy</label>
                        <input type="file" accept="image/*" onChange={handleFileUpload('rcBook')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 cursor-pointer" />
                        {data.docs.rcBook && <img src={data.docs.rcBook} className="mt-2 w-full h-32 object-contain bg-gray-50 rounded-lg border border-dashed p-1" alt="RC Book" />}
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Insurance Policy</label>
                        <input type="file" accept="image/*" onChange={handleFileUpload('insurance')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 cursor-pointer" />
                        {data.docs.insurance && <img src={data.docs.insurance} className="mt-2 w-full h-32 object-contain bg-gray-50 rounded-lg border border-dashed p-1" alt="Insurance" />}
                      </div>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">GPay Payment Screenshot</label>
                        <input type="file" accept="image/*" onChange={handleFileUpload('gpayScreenshot')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 cursor-pointer" />
                        {data.docs.gpayScreenshot && <img src={data.docs.gpayScreenshot} className="mt-2 w-full h-32 object-contain bg-gray-50 rounded-lg border border-dashed p-1" alt="GPay Screenshot" />}
                      </div>
                      <div className="md:col-span-2 mt-4 pt-4 border-t border-gray-100">
                        <h4 className="text-sm font-bold text-gray-400 uppercase mb-4 tracking-widest">ID Verification</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Seller ID Proof</label>
                            <input type="file" accept="image/*" onChange={handleFileUpload('sellerId')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 cursor-pointer" />
                            {data.docs.sellerId && <img src={data.docs.sellerId} className="mt-2 w-full h-32 object-contain bg-gray-50 rounded-lg border border-dashed p-1" alt="Seller ID" />}
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">Buyer ID Proof</label>
                            <input type="file" accept="image/*" onChange={handleFileUpload('buyerId')} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-red-50 file:text-red-700 hover:file:bg-red-100 cursor-pointer" />
                            {data.docs.buyerId && <img src={data.docs.buyerId} className="mt-2 w-full h-32 object-contain bg-gray-50 rounded-lg border border-dashed p-1" alt="Buyer ID" />}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            )}

            {step === FormStep.Preview && (
              <div className="animate-fadeIn">
                <AgreementPreview data={data} onEdit={() => setStep(FormStep.Agreement)} />
              </div>
            )}

            <div className="mt-8 flex justify-between items-center no-print">
              <button 
                onClick={prev} 
                disabled={step === FormStep.Parties}
                className="px-6 py-2.5 rounded-xl font-semibold border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                Back
              </button>
              {step < FormStep.Preview ? (
                <button 
                  onClick={next}
                  className="px-8 py-2.5 rounded-xl font-bold bg-red-600 text-white shadow-lg shadow-red-200 hover:bg-red-700 hover:translate-y-[-1px] transition-all"
                >
                  Continue
                </button>
              ) : (
                <button 
                  onClick={() => window.location.reload()}
                  className="px-8 py-2.5 rounded-xl font-bold bg-green-600 text-white shadow-lg shadow-green-200 hover:bg-green-700 hover:translate-y-[-1px] transition-all"
                >
                  Create New
                </button>
              )}
            </div>
          </div>

          {step !== FormStep.Preview && (
            <aside className="col-span-1 lg:col-span-4 no-print">
              <div className="bg-gray-900 text-white rounded-2xl p-6 sticky top-24 shadow-xl border border-gray-800">
                <div className="flex items-center gap-2 mb-6 border-b border-gray-700 pb-4">
                   <div className="w-8 h-8 bg-red-600 rounded flex items-center justify-center font-bold text-sm">P</div>
                   <h3 className="text-xl font-bold">Agreement Detail</h3>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <span className="text-xs text-gray-400 uppercase font-bold block mb-1">Parties</span>
                    <p className="text-sm">Seller: <span className="text-red-400 font-medium">{data.seller.name || '---'}</span></p>
                    <p className="text-sm">Buyer: <span className="text-red-400 font-medium">{data.buyer.name || '---'}</span></p>
                  </div>

                  <div>
                    <span className="text-xs text-gray-400 uppercase font-bold block mb-1">Vehicle</span>
                    <p className="text-sm font-medium">{data.car.brandModel || 'Vehicle Details Not Set'}</p>
                    {data.car.regNumber && <p className="text-xs text-gray-400 mt-0.5">Reg: {data.car.regNumber}</p>}
                  </div>

                  <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
                    <span className="text-xs text-gray-400 uppercase font-bold block mb-2">Financials</span>
                    <div className="flex justify-between items-end mb-1">
                      <span className="text-xs text-gray-400">Sale Price</span>
                      <span className="text-sm font-bold">₹ {data.agreement.sellingPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-end mb-1">
                      <span className="text-xs text-gray-400">Advance</span>
                      <span className="text-xs text-green-400 font-medium">₹ {data.agreement.advancePaid.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-end border-t border-gray-700 mt-2 pt-2">
                      <span className="text-xs text-gray-400 font-bold">Final Balance</span>
                      <span className="text-xl font-black text-red-500">₹ {data.agreement.balanceAmount.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="bg-red-900/20 p-4 rounded-xl text-center border border-red-900/30">
                    <p className="text-[10px] text-red-200 uppercase font-black tracking-tighter italic">"Trust • Transparency • Priya Cars"</p>
                  </div>
                </div>
              </div>
            </aside>
          )}

        </div>
      </main>
      
      <footer className="mt-12 text-center text-gray-400 text-sm no-print">
        <p>© 2024 Priya Cars. Professional Documentation System.</p>
      </footer>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}</style>
    </div>
  );
};

export default App;