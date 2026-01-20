'use client';

// Bill Details Form Component - Editorial Style
// Collects additional information for analysis

import { useState } from 'react';

interface UploadedFile {
  file: File;
  preview: string;
  id: string;
}

interface BillDetails {
  hospitalName: string;
  dateOfService: string;
  totalBilled: string;
  hasInsurance: boolean;
  insuranceType?: string;
  householdSize: string;
  annualIncome: string;
  isEmergency: boolean;
  additionalNotes: string;
}

interface BillDetailsFormProps {
  onSubmit: (details: BillDetails) => void;
  onBack: () => void;
  initialData: BillDetails | null;
  uploadedFiles: UploadedFile[];
}

export function BillDetailsForm({
  onSubmit,
  onBack,
  initialData,
  uploadedFiles,
}: BillDetailsFormProps) {
  const [formData, setFormData] = useState<BillDetails>(
    initialData || {
      hospitalName: '',
      dateOfService: '',
      totalBilled: '',
      hasInsurance: false,
      insuranceType: '',
      householdSize: '1',
      annualIncome: '',
      isEmergency: false,
      additionalNotes: '',
    }
  );

  const [errors, setErrors] = useState<Partial<Record<keyof BillDetails, string>>>({});

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof BillDetails, string>> = {};

    if (!formData.hospitalName.trim()) {
      newErrors.hospitalName = 'Hospital name is required';
    }
    if (!formData.totalBilled || parseFloat(formData.totalBilled) <= 0) {
      newErrors.totalBilled = 'Please enter a valid bill amount';
    }
    if (!formData.householdSize || parseInt(formData.householdSize) < 1) {
      newErrors.householdSize = 'Please enter your household size';
    }
    if (!formData.annualIncome || parseFloat(formData.annualIncome) < 0) {
      newErrors.annualIncome = 'Please enter your annual income';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit(formData);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (errors[name as keyof BillDetails]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Uploaded Files Summary */}
      <div className="border-l-2 border-sage-500 bg-sage-50/50 p-4">
        <div className="flex items-center gap-3">
          <svg className="w-5 h-5 text-sage-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="text-charcoal-800 font-medium">
              {uploadedFiles.length} file{uploadedFiles.length > 1 ? 's' : ''} uploaded
            </p>
            <p className="text-sm text-charcoal-500">
              {uploadedFiles.map((f) => f.file.name).join(', ')}
            </p>
          </div>
        </div>
      </div>

      {/* Bill Information */}
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <span className="font-display text-3xl text-charcoal-200">01</span>
          <div>
            <h3 className="font-display text-xl text-charcoal-800">Bill Information</h3>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 pl-12">
          <div>
            <label htmlFor="hospitalName" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
              Hospital / Provider Name *
            </label>
            <input
              type="text"
              id="hospitalName"
              name="hospitalName"
              value={formData.hospitalName}
              onChange={handleChange}
              placeholder="e.g., St. Mary's Hospital"
              className={`w-full px-0 py-3 border-0 border-b bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:ring-0 focus:outline-none transition-colors ${
                errors.hospitalName ? 'border-red-400' : 'border-charcoal-200 focus:border-charcoal-800'
              }`}
            />
            {errors.hospitalName && (
              <p className="mt-2 text-sm text-red-500">{errors.hospitalName}</p>
            )}
          </div>

          <div>
            <label htmlFor="dateOfService" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
              Date of Service
            </label>
            <input
              type="date"
              id="dateOfService"
              name="dateOfService"
              value={formData.dateOfService}
              onChange={handleChange}
              className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label htmlFor="totalBilled" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
              Total Amount Billed *
            </label>
            <div className="relative">
              <span className="absolute left-0 top-1/2 -translate-y-1/2 text-charcoal-400">$</span>
              <input
                type="number"
                id="totalBilled"
                name="totalBilled"
                value={formData.totalBilled}
                onChange={handleChange}
                placeholder="0.00"
                className={`w-full px-0 py-3 pl-4 border-0 border-b bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:ring-0 focus:outline-none transition-colors ${
                  errors.totalBilled ? 'border-red-400' : 'border-charcoal-200 focus:border-charcoal-800'
                }`}
              />
            </div>
            {errors.totalBilled && (
              <p className="mt-2 text-sm text-red-500">{errors.totalBilled}</p>
            )}
          </div>

          <div>
            <label className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
              Was this an emergency visit?
            </label>
            <div className="flex gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="isEmergency"
                  checked={formData.isEmergency}
                  onChange={() => setFormData((prev) => ({ ...prev, isEmergency: true }))}
                  className="w-4 h-4 text-charcoal-800 border-charcoal-300 focus:ring-charcoal-500"
                />
                <span className="text-charcoal-600">Yes</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="isEmergency"
                  checked={!formData.isEmergency}
                  onChange={() => setFormData((prev) => ({ ...prev, isEmergency: false }))}
                  className="w-4 h-4 text-charcoal-800 border-charcoal-300 focus:ring-charcoal-500"
                />
                <span className="text-charcoal-600">No</span>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Insurance Information */}
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <span className="font-display text-3xl text-charcoal-200">02</span>
          <div>
            <h3 className="font-display text-xl text-charcoal-800">Insurance Status</h3>
          </div>
        </div>

        <div className="pl-12 space-y-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="hasInsurance"
              checked={formData.hasInsurance}
              onChange={handleChange}
              className="w-5 h-5 text-charcoal-800 border-charcoal-300 focus:ring-charcoal-500"
            />
            <span className="text-charcoal-600">I had insurance at the time of service</span>
          </label>

          {formData.hasInsurance && (
            <div className="transition-all">
              <label htmlFor="insuranceType" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                Insurance Type
              </label>
              <select
                id="insuranceType"
                name="insuranceType"
                value={formData.insuranceType}
                onChange={handleChange}
                className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors"
              >
                <option value="">Select insurance type</option>
                <option value="employer">Employer-provided</option>
                <option value="marketplace">ACA Marketplace</option>
                <option value="medicare">Medicare</option>
                <option value="medicaid">Medicaid</option>
                <option value="other">Other</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Financial Information */}
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <span className="font-display text-3xl text-charcoal-200">03</span>
          <div>
            <h3 className="font-display text-xl text-charcoal-800">Financial Information</h3>
            <p className="text-sm text-charcoal-400">For charity care eligibility</p>
          </div>
        </div>

        <div className="pl-12 space-y-6">
          <div className="border-l-2 border-teal-500 bg-teal-50/50 p-4">
            <p className="text-sm text-charcoal-600">
              This information helps us check if you qualify for financial assistance. Many people
              don't realize they're eligible for 50-100% off their bill.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="householdSize" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                Household Size *
              </label>
              <select
                id="householdSize"
                name="householdSize"
                value={formData.householdSize}
                onChange={handleChange}
                className={`w-full px-0 py-3 border-0 border-b bg-transparent text-charcoal-800 focus:ring-0 focus:outline-none transition-colors ${
                  errors.householdSize ? 'border-red-400' : 'border-charcoal-200 focus:border-charcoal-800'
                }`}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? 'person' : 'people'}
                  </option>
                ))}
              </select>
              {errors.householdSize && (
                <p className="mt-2 text-sm text-red-500">{errors.householdSize}</p>
              )}
            </div>

            <div>
              <label htmlFor="annualIncome" className="block text-[0.75rem] uppercase tracking-[0.15em] text-charcoal-500 mb-3">
                Annual Household Income *
              </label>
              <div className="relative">
                <span className="absolute left-0 top-1/2 -translate-y-1/2 text-charcoal-400">$</span>
                <input
                  type="number"
                  id="annualIncome"
                  name="annualIncome"
                  value={formData.annualIncome}
                  onChange={handleChange}
                  placeholder="0"
                  className={`w-full px-0 py-3 pl-4 border-0 border-b bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:ring-0 focus:outline-none transition-colors ${
                    errors.annualIncome ? 'border-red-400' : 'border-charcoal-200 focus:border-charcoal-800'
                  }`}
                />
              </div>
              {errors.annualIncome && (
                <p className="mt-2 text-sm text-red-500">{errors.annualIncome}</p>
              )}
              <p className="mt-2 text-xs text-charcoal-400">
                Include all income sources before taxes
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Notes */}
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <span className="font-display text-3xl text-charcoal-200">04</span>
          <div>
            <h3 className="font-display text-xl text-charcoal-800">Additional Notes</h3>
            <p className="text-sm text-charcoal-400">Optional</p>
          </div>
        </div>

        <div className="pl-12">
          <textarea
            id="additionalNotes"
            name="additionalNotes"
            value={formData.additionalNotes}
            onChange={handleChange}
            rows={3}
            placeholder="Any additional context about your bill or situation..."
            className="w-full px-0 py-3 border-0 border-b border-charcoal-200 bg-transparent text-charcoal-800 placeholder-charcoal-300 focus:border-charcoal-800 focus:ring-0 focus:outline-none transition-colors resize-none"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-4 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="px-6 py-3 font-medium text-charcoal-600 border border-charcoal-200 hover:border-charcoal-400 transition-colors"
        >
          Back
        </button>
        <button
          type="submit"
          className="flex-1 py-4 bg-charcoal-800 text-cream-50 font-medium hover:bg-charcoal-900 transition-all flex items-center justify-center gap-3"
        >
          Continue to Payment
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </button>
      </div>
    </form>
  );
}
