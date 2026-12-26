'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, ArrowLeft, Loader2, HelpCircle } from 'lucide-react';
import Link from 'next/link';
/* eslint-disable */

function PaymentVerification() {
  const searchParams = useSearchParams();
  const [isVerifying, setIsVerifying] = useState(true);
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'pending' | 'error'>('pending');
  const [paymentDetails, setPaymentDetails] = useState<any>(null);

  const paymentId = searchParams.get('payment_id');
  const sourceId = searchParams.get('source_id');

  useEffect(() => {
    const controller = new AbortController();

    async function verifyPayment() {
      if (!paymentId) {
        setIsVerifying(false);
        setPaymentStatus('error');
        return;
      }

      try {
        if (sourceId) {
          const response = await fetch(`/api/payment/verifysource?source_id=${sourceId}`, {
            signal: controller.signal,
          });
          const result = await response.json();
          if (controller.signal.aborted) return;

          if (result.body?.data?.attributes?.status === 'paid') {
            setPaymentStatus('success');
            setPaymentDetails(result.body.data);
          } else {
            setPaymentStatus('pending');
          }
        } else {
          setPaymentStatus('success');
        }
      } catch {
        if (controller.signal.aborted) return;
        setPaymentStatus('error');
      } finally {
        if (!controller.signal.aborted) {
          setIsVerifying(false);
        }
      }
    }

    verifyPayment();
    return () => controller.abort();
  }, [paymentId, sourceId]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-4">
      <div className="w-full max-w-md overflow-hidden rounded-lg border border-border bg-card">
        <div
          className={`flex justify-center p-6 ${
            isVerifying
              ? 'bg-surface-subtle text-primary'
              : paymentStatus === 'success'
                ? 'bg-status-success-subtle text-status-success-foreground'
                : 'bg-status-warning-subtle text-status-warning-foreground'
          }`}
        >
          {isVerifying ? (
            <Loader2 className="h-12 w-12 animate-spin" aria-hidden="true" />
          ) : paymentStatus === 'success' ? (
            <CheckCircle className="h-12 w-12" aria-hidden="true" />
          ) : (
            <HelpCircle className="h-12 w-12" aria-hidden="true" />
          )}
        </div>

        <div className="p-6">
          <h1 className="mb-2 text-center text-xl font-semibold text-foreground">
            {isVerifying
              ? 'Verifying Payment...'
              : paymentStatus === 'success'
                ? 'Payment Successful'
                : paymentStatus === 'pending'
                  ? 'Payment Processing'
                  : 'Verification Error'}
          </h1>

          <p className="mb-6 text-center text-sm text-muted-foreground">
            {isVerifying
              ? 'Please wait while we verify your payment.'
              : paymentStatus === 'success'
                ? 'Thank you for your payment. Your transaction has been completed.'
                : paymentStatus === 'pending'
                  ? 'Your payment is being processed. This might take a few moments.'
                  : 'We could not verify your payment. If you believe this is an error, please contact support.'}
          </p>

          {paymentDetails && (
            <div className="mb-6 border-t border-border pt-4">
              <h2 className="mb-2 text-sm font-semibold text-foreground">Payment Details</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Reference</span>
                  <span className="font-clinical font-medium text-foreground">
                    {paymentDetails.id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-clinical font-medium text-foreground">
                    ₱{(paymentDetails.attributes.amount / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-clinical font-medium text-foreground">
                    {new Date().toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          )}

          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function PaymentLoadingFallback() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-center">
        <Loader2 className="mx-auto mb-3 h-10 w-10 animate-spin text-primary" aria-hidden="true" />
        <h1 className="mb-1 text-lg font-semibold text-foreground">Loading Payment Information</h1>
        <p className="text-sm text-muted-foreground">Please wait while we load your payment details.</p>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentLoadingFallback />}>
      <PaymentVerification />
    </Suspense>
  );
}