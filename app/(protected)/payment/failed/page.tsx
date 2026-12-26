'use client';
/* eslint-disable */
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { XCircle, ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';

function PaymentFailedContent() {
  const searchParams = useSearchParams();
  const [isVerifying, setIsVerifying] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const sourceId = searchParams.get('source_id');
  const errorCode = searchParams.get('error_code');

  useEffect(() => {
    const controller = new AbortController();

    async function verifyFailure() {
      try {
        if (errorCode) {
          switch (errorCode) {
            case 'authentication_failed':
              setErrorMessage('Authentication with the payment provider failed.');
              break;
            case 'processing_error':
              setErrorMessage('An error occurred while processing your payment.');
              break;
            case 'insufficient_funds':
              setErrorMessage('Insufficient funds in your account to complete this payment.');
              break;
            case 'expired_card':
              setErrorMessage('The card you are using has expired.');
              break;
            default:
              setErrorMessage('Your payment could not be processed. Please try again.');
          }
        } else if (sourceId) {
          const response = await fetch(`/api/payment/verifysource?source_id=${sourceId}`, {
            signal: controller.signal,
          });
          const result = await response.json();
          if (controller.signal.aborted) return;

          if (result.error) {
            setErrorMessage(result.error.detail || 'Payment verification failed.');
          } else if (result.body?.data?.attributes?.status === 'failed') {
            setErrorMessage(result.body.data.attributes.failure_code || 'Payment failed.');
          } else {
            setErrorMessage('Your payment could not be processed. Please try again.');
          }
        } else {
          setErrorMessage('Payment failed. Please try again or choose a different payment method.');
        }
      } catch {
        if (controller.signal.aborted) return;
        setErrorMessage('An error occurred while checking payment status.');
      } finally {
        if (!controller.signal.aborted) {
          setIsVerifying(false);
        }
      }
    }

    verifyFailure();
    return () => controller.abort();
  }, [errorCode, sourceId]);

  return (
    <div className="w-full max-w-md overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex justify-center bg-status-danger-subtle p-6 text-status-danger-foreground">
        {isVerifying ? (
          <Loader2 className="h-12 w-12 animate-spin" aria-hidden="true" />
        ) : (
          <XCircle className="h-12 w-12" aria-hidden="true" />
        )}
      </div>

      <div className="p-6">
        <h1 className="mb-2 text-center text-xl font-semibold text-foreground">
          {isVerifying ? 'Checking Payment Status...' : 'Payment Failed'}
        </h1>

        <p className="mb-6 text-center text-sm text-muted-foreground">
          {isVerifying
            ? 'Please wait while we check your payment status.'
            : errorMessage}
        </p>

        <Link
          href="/"
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-border bg-secondary px-4 py-2.5 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    </div>
  );
}

export default function PaymentFailedPage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-4">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 text-center">
            <Loader2 className="mx-auto mb-3 h-10 w-10 animate-spin text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">Loading payment information...</p>
          </div>
        }
      >
        <PaymentFailedContent />
      </Suspense>
    </div>
  );
}