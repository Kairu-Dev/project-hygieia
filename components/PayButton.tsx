'use client';

import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CreditCard,
  DollarSign,
  Loader2,
  Shield,
  Zap,
} from 'lucide-react';

interface PaymentPatient {
  first_name: string;
  last_name: string;
  phone: string;
  email: string;
}

interface PaymentProps {
  id: string;
  total_amount: number;
  discount: number;
  amount_paid: number;
  receipt_number: string;
  patient: PaymentPatient;
}

interface PayButtonProps {
  payment: PaymentProps;
}

export function PayButton({ payment }: PayButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    customerName: `${payment.patient.first_name} ${payment.patient.last_name}`.trim(),
    phone: payment.patient.phone || '',
    email: payment.patient.email || '',
  });

  const balance = Math.max(
    0,
    payment.total_amount - payment.discount - payment.amount_paid
  );
  const hasBalance = balance > 0;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePayNow = () => {
    setErrorMessage(null);
    setShowPaymentOptions((prev) => !prev);
  };

  const initiatePayment = async (method: string) => {
    setIsLoading(true);
    setSelectedMethod(method);
    setErrorMessage(null);

    try {
      const origin = window.location.origin;
      const checkoutResponse = await fetch('/api/payments/createCheckoutSession', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: Math.round(balance * 100),
          paymentId: Number(payment.id),
          paymentMethod: method,
          description: `Payment for Receipt #${payment.receipt_number || 'N/A'}`,
          referenceNumber: String(payment.receipt_number || payment.id),
          successUrl: `${origin}/payment/success?payment_id=${encodeURIComponent(payment.id)}`,
          cancelUrl: `${origin}/payment/failed?payment_id=${encodeURIComponent(payment.id)}`,
          billing: {
            name: formData.customerName,
            phone: formData.phone,
            email: formData.email,
          },
        }),
      });

      if (!checkoutResponse.ok) {
        const errBody = (await checkoutResponse.json().catch(() => null)) as {
          error?: string;
        } | null;
        setErrorMessage(
          errBody?.error || 'Unable to start payment checkout. Please try again.'
        );
        return;
      }

      const checkoutResult = (await checkoutResponse.json()) as {
        body?: {
          data?: {
            attributes?: {
              checkout_url?: string;
            };
          };
        };
      };

      const checkoutUrl = checkoutResult.body?.data?.attributes?.checkout_url;

      if (!checkoutUrl) {
        setErrorMessage(
          'Payment provider did not return a checkout URL. Please try again.'
        );
        return;
      }

      window.location.href = checkoutUrl;
    } catch {
      setErrorMessage(
        'Network error while starting payment checkout. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!hasBalance) {
    return null;
  }

  return (
    <div className="mt-6 rounded-lg border border-border bg-card p-5 text-card-foreground">
      <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
        <Zap className="h-4 w-4 text-primary" aria-hidden="true" />
        <h3 className="text-base font-semibold text-foreground">
          Payment Portal
        </h3>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <button
        type="button"
        onClick={handlePayNow}
        disabled={isLoading}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Processing...</span>
          </>
        ) : (
          <>
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span className="font-clinical">
              Pay Now — ₱{balance.toFixed(2)}
            </span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>

      {showPaymentOptions && !isLoading && (
        <div className="mt-5 rounded-lg border border-border bg-surface-subtle p-4">
          <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <CreditCard className="h-4 w-4" aria-hidden="true" />
            Select Payment Method
          </h4>

          <div className="mb-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { id: 'card', label: 'Hosted Card Checkout', icon: CreditCard },
              { id: 'gcash', label: 'GCash', icon: DollarSign },
              { id: 'grab_pay', label: 'GrabPay', icon: DollarSign },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setSelectedMethod(id);
                }}
                className={`flex items-center gap-2.5 rounded-md border px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  selectedMethod === id
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-card text-foreground hover:bg-muted'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {selectedMethod && (
            <div className="rounded-md border border-border bg-card p-4">
              <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <Shield className="h-4 w-4" aria-hidden="true" />
                Billing Information
              </h4>

              <div className="mb-4 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Customer Name
                  </label>
                  <input
                    type="text"
                    name="customerName"
                    value={formData.customerName}
                    onChange={handleInputChange}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    placeholder="09XXXXXXXXX"
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">
                    Email Address
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    placeholder="email@example.com"
                    required
                  />
                </div>
              </div>

              {selectedMethod === 'card' && (
                <p className="mb-4 rounded-md border border-border bg-surface-subtle p-3 text-xs text-muted-foreground">
                  You will be redirected to PayMongo&apos;s secure hosted checkout to enter your card details. No card numbers or CVV codes are collected by this app.
                </p>
              )}

              <button
                type="button"
                onClick={() => initiatePayment(selectedMethod)}
                disabled={isLoading}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <>
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    <span>Continue to Secure Checkout</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
