import React, { useState } from 'react';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sparkles,
  ChevronDown,
  Headphones,
  FileCheck
} from 'lucide-react';
import { apiClient } from '../../../services/apiClient';
import { getErrorMessage } from '../../../utils/errorMessage';
import { useSiteSettings } from '../../../services/settingsService';

interface FormState {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export const ContactUsPage: React.FC = () => {
  const { settings } = useSiteSettings();
  const [formData, setFormData] = useState<FormState>({
    fullName: '',
    email: '',
    subject: '',
    message: '',
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(prevIndex => (prevIndex === index ? null : index));
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full Name is required';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email Address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    } else if (formData.subject.trim().length < 4) {
      newErrors.subject = 'Subject must be at least 4 characters';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.trim().length < 15) {
      newErrors.message = 'Please provide at least 15 characters describing your inquiry';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Connect to existing backend support ticket module
      await apiClient.post('/support', {
        name: formData.fullName,
        title: formData.subject,
        description: formData.message,
        metadata: {
          email: formData.email,
          channel: 'public_contact_form',
          submittedAt: new Date().toISOString(),
        },
      });

      setSubmitSuccess(true);
      setFormData({ fullName: '', email: '', subject: '', message: '' });
      setErrors({});
    } catch (err) {
      // Explicit error handling: do NOT pretend message was saved if backend failed
      const msg = getErrorMessage(
        err,
        `Unable to transmit message to the support service at this time. Please verify that the backend API is running or email us directly at ${settings.supportEmail || 'support@fitnesstracker.local'}.`
      );
      setErrorMessage(msg);
      setSubmitSuccess(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactFaqs = [
    {
      q: 'How quickly does the support team reply?',
      a: 'Inquiries submitted through this form are logged to the support ticket queue in MongoDB and reviewed by an administrator in the Admin Panel. No fixed response-time guarantee is provided.',
      badge: 'Ticket Queue',
      icon: Clock,
    },
    {
      q: 'I am a certified trainer wanting to join. Where do I apply?',
      a: 'Trainers can create an account via the Trainer Portal registration and upload accredited certification documents for administrator review and approval.',
      badge: 'Accreditation',
      icon: FileCheck,
    },
    {
      q: 'What should I do if I discover a technical bug?',
      a: 'Please describe the exact steps to reproduce the issue in the message box, including your device and browser, and our engineering team will inspect the audit logs.',
      badge: 'Quality & Bugs',
      icon: AlertCircle,
    }
  ];

  return (
    <div className="w-full bg-white text-[#26332D]">
      {/* 1. CONTACT HERO */}
      <section className="relative pt-8 pb-14 sm:pt-10 sm:pb-16 lg:pt-14 lg:pb-20 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#DDE7E2] text-xs font-semibold text-[#159B65] shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#159B65]" />
              <span>We're Here to Support Your Journey</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#26332D] leading-[1.15]">
              Get in Touch with Our <br />
              <span className="text-[#159B65]">Platform Support Team.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#4A5B53] leading-relaxed max-w-2xl">
              Have questions regarding feature capabilities, trainer accreditation, or system architecture? Reach out and we will assist promptly.
            </p>
          </div>
        </div>
      </section>

      {/* 2. CONTACT FORM & COMPANY INFORMATION */}
      <section className="py-16 sm:py-20 lg:py-24 bg-white border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            
            {/* Left: Contact Form */}
            <div className="lg:col-span-7 bg-[#F4F8F6] p-7 sm:p-10 lg:p-12 rounded-3xl border border-[#DDE7E2] shadow-xs">
              <div className="space-y-2 mb-8">
                <span className="text-xs font-bold uppercase tracking-widest text-[#159B65]">
                  Direct Inquiry Form
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#26332D] tracking-tight">
                  Send a Detailed Message
                </h2>
                <p className="text-sm text-[#4A5B53] leading-relaxed">
                  All submissions are routed directly to our backend support ticket dispatch queue.
                </p>
              </div>

              {/* Success Notification Banner */}
              {submitSuccess && (
                <div className="mb-8 p-5 rounded-2xl bg-[#EBF7F1] border border-[#159B65]/40 text-[#26332D] flex items-start gap-3 shadow-xs">
                  <CheckCircle2 className="w-5 h-5 text-[#159B65] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold text-[#159B65]">Inquiry Successfully Dispatched!</p>
                    <p className="text-[#4A5B53] mt-1 leading-relaxed">
                      Your support ticket has been recorded in our backend system. Our platform team will review your message shortly.
                    </p>
                  </div>
                </div>
              )}

              {/* Error Alert Banner */}
              {errorMessage && (
                <div className="mb-8 p-5 rounded-2xl bg-[#EBF7F1] border border-[#DDE7E2] text-[#26332D] flex items-start gap-3 shadow-xs">
                  <AlertCircle className="w-5 h-5 text-[#26332D] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-bold text-[#26332D]">Dispatch Error</p>
                    <p className="text-[#4A5B53] mt-1 leading-relaxed">{errorMessage}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {/* Full Name */}
                <div>
                  <label htmlFor="fullName" className="block text-xs font-bold uppercase tracking-wider text-[#26332D] mb-2">
                    Full Name <span className="text-[#159B65]">*</span>
                  </label>
                  <input
                    type="text"
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="e.g. Eleanor Vance"
                    className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-[#26332D] placeholder-[#4A5B53]/50 focus:outline-none focus:ring-2 focus:ring-[#159B65] transition-all shadow-2xs ${
                      errors.fullName ? 'border-[#DDE7E2]' : 'border-[#DDE7E2]'
                    }`}
                  />
                  {errors.fullName && (
                    <p className="text-xs text-[#26332D] mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{errors.fullName}</span>
                    </p>
                  )}
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-[#26332D] mb-2">
                    Email Address <span className="text-[#159B65]">*</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="e.g. eleanor@example.com"
                    className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-[#26332D] placeholder-[#4A5B53]/50 focus:outline-none focus:ring-2 focus:ring-[#159B65] transition-all shadow-2xs ${
                      errors.email ? 'border-[#DDE7E2]' : 'border-[#DDE7E2]'
                    }`}
                  />
                  {errors.email && (
                    <p className="text-xs text-[#26332D] mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                {/* Subject */}
                <div>
                  <label htmlFor="subject" className="block text-xs font-bold uppercase tracking-wider text-[#26332D] mb-2">
                    Inquiry Subject <span className="text-[#159B65]">*</span>
                  </label>
                  <input
                    type="text"
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="e.g. Question regarding trainer verification"
                    className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-[#26332D] placeholder-[#4A5B53]/50 focus:outline-none focus:ring-2 focus:ring-[#159B65] transition-all shadow-2xs ${
                      errors.subject ? 'border-[#DDE7E2]' : 'border-[#DDE7E2]'
                    }`}
                  />
                  {errors.subject && (
                    <p className="text-xs text-[#26332D] mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{errors.subject}</span>
                    </p>
                  )}
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="message" className="block text-xs font-bold uppercase tracking-wider text-[#26332D] mb-2">
                    Detailed Message <span className="text-[#159B65]">*</span>
                  </label>
                  <textarea
                    id="message"
                    rows={5}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Please provide complete context regarding your question or request..."
                    className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-[#26332D] placeholder-[#4A5B53]/50 focus:outline-none focus:ring-2 focus:ring-[#159B65] transition-all shadow-2xs ${
                      errors.message ? 'border-[#DDE7E2]' : 'border-[#DDE7E2]'
                    }`}
                  />
                  {errors.message && (
                    <p className="text-xs text-[#26332D] mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{errors.message}</span>
                    </p>
                  )}
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl text-sm font-semibold text-white bg-[#159B65] hover:bg-[#159B65] disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Transmitting Ticket...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Inquiry</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Right: Company & Support Information */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-widest text-[#159B65]">
                  Platform Channels
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#26332D] tracking-tight">
                  Operational Information
                </h2>
                <p className="text-sm text-[#4A5B53] leading-relaxed">
                  Direct contact telemetry and headquarters details for platform inquiries.
                </p>
              </div>

              {/* Contact Cards */}
              <div className="space-y-3.5">
                <div className="p-5 sm:p-6 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-4 transition-all hover:border-[#159B65]/40 hover:bg-white shadow-xs">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shrink-0 shadow-2xs">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#26332D]">Electronic Mail</h3>
                    <p className="text-xs text-[#4A5B53] mt-1 font-mono">{settings.supportEmail || 'support@fitnesstracker.local'}</p>
                    <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EBF7F1] text-[#159B65] mt-1.5">
                      Primary Helpdesk Queue
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-4 transition-all hover:border-[#159B65]/40 hover:bg-white shadow-xs">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shrink-0 shadow-2xs">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#26332D]">Telephone Support</h3>
                    <p className="text-xs text-[#4A5B53] mt-1 font-mono">{settings.contactPhone || '+1 (800) 555-0199'}</p>
                    <p className="text-[11px] text-[#4A5B53] mt-1">Mon - Fri, 8:00 AM - 6:00 PM PST</p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-4 transition-all hover:border-[#159B65]/40 hover:bg-white shadow-xs">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shrink-0 shadow-2xs">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#26332D]">Headquarters</h3>
                    <p className="text-xs text-[#4A5B53] mt-1">500 Howard Street, Suite 400</p>
                    <p className="text-xs text-[#4A5B53]">{settings.officeAddress || 'San Francisco, CA 94105'}</p>
                    <p className="text-[11px] text-[#4A5B53] mt-1 italic">[Academic Campus Demonstration]</p>
                  </div>
                </div>

                <div className="p-5 sm:p-6 rounded-2xl bg-[#F4F8F6] border border-[#DDE7E2] flex items-start gap-4 transition-all hover:border-[#159B65]/40 hover:bg-white shadow-xs">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#DDE7E2] flex items-center justify-center text-[#159B65] shrink-0 shadow-2xs">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#26332D]">Service Level Agreement</h3>
                    <p className="text-xs text-[#4A5B53] mt-1">Ticket Triaging: &lt; 24 Hours</p>
                    <p className="text-xs text-[#4A5B53]">Trainer Verification: &lt; 48 Hours</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 3. REDESIGNED PRE-CONTACT COMMON INQUIRIES FAQ */}
      <section className="py-16 sm:py-20 lg:py-24 bg-[#F4F8F6] border-b border-[#DDE7E2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            
            {/* Left Contextual Column */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-bold text-[#159B65] mb-2">
                  <HelpCircle className="w-3.5 h-3.5 text-[#159B65]" />
                  <span>Immediate Answers</span>
                </span>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#26332D] tracking-tight leading-snug">
                  Pre-Contact Common Inquiries
                </h2>
                <p className="text-sm sm:text-base text-[#4A5B53] mt-3 leading-relaxed">
                  Save time before submitting a message. Review verified answers regarding ticket turnaround times, trainer verification requirements, and bug reporting procedures.
                </p>
              </div>

              {/* Direct Helpdesk Assurance Card */}
              <div className="p-6 rounded-2xl bg-white border border-[#DDE7E2] shadow-xs space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#EBF7F1] flex items-center justify-center text-[#159B65] shrink-0">
                    <Headphones className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#26332D]">Need Urgent Assistance?</h4>
                    <p className="text-xs text-[#4A5B53]">Support tickets are stored and reviewed in the Admin Panel</p>
                  </div>
                </div>
                <p className="text-xs text-[#4A5B53] leading-relaxed">
                  If your inquiry concerns a trainer booking or account verification, include the relevant details so an administrator can locate the record.
                </p>
                <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#159B65]">
                  <span className="w-2 h-2 rounded-full bg-[#159B65]" />
                  <span>Requests are recorded as support tickets</span>
                </div>
              </div>
            </div>

            {/* Right Accordion Column */}
            <div className="lg:col-span-7 space-y-4">
              {contactFaqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                const IconComponent = faq.icon;

                return (
                  <div
                    key={idx}
                    className={`rounded-2xl transition-all duration-300 border ${
                      isOpen
                        ? 'bg-white border-[#159B65] shadow-md'
                        : 'bg-white border-[#DDE7E2] hover:border-[#159B65]/40 shadow-xs'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFaq(idx)}
                      className="w-full text-left p-5 sm:p-6 flex items-start justify-between gap-4 cursor-pointer focus:outline-none"
                      aria-expanded={isOpen}
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isOpen
                              ? 'bg-[#159B65] text-white'
                              : 'bg-[#F4F8F6] text-[#159B65] border border-[#DDE7E2]'
                          }`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F4F8F6] border border-[#DDE7E2] text-[#159B65]">
                              {faq.badge}
                            </span>
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-[#26332D] leading-snug">
                            {faq.q}
                          </h3>
                        </div>
                      </div>

                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border transition-transform duration-200 ${
                          isOpen
                            ? 'rotate-180 bg-[#EBF7F1] border-[#159B65] text-[#159B65]'
                            : 'bg-[#F4F8F6] border-[#DDE7E2] text-[#4A5B53]'
                        }`}
                      >
                        <ChevronDown className="w-4 h-4" />
                      </div>
                    </button>

                    {isOpen && (
                      <div className="px-5 sm:px-6 pb-6 pt-1">
                        <div className="pt-3 border-t border-[#DDE7E2]/60 text-sm text-[#4A5B53] leading-relaxed">
                          {faq.a}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

          </div>
        </div>
      </section>
    </div>
  );
};

export default ContactUsPage;
