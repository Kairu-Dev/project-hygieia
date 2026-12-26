'use client';
/* eslint-disable */
import { useState } from 'react';
import { CreditCard, DollarSign, Loader2, Zap, Shield, ArrowRight } from 'lucide-react';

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
  payment?: PaymentProps;
}

export function PayButton({ payment = { 
  id: '1747795081903', 
  total_amount: 250, 
  discount: 0, 
  amount_paid: 0, 
  receipt_number: '1234', 
  patient: { 
    first_name: '', 
    last_name: '', 
    phone: '', 
    email: '' 
  } 
} }: PayButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    customerName: '',
    phone: '',
    email: '',
    cardHolder: '',
    cardNumber: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: ''
  });

  // Calculate balance
  const balance = payment.total_amount - payment.discount - payment.amount_paid;
  const hasBalance = balance > 0;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePayNow = () => {
    setShowPaymentOptions(!showPaymentOptions);
  };

  const initiatePayment = async (method: string) => {
    setIsLoading(true);
    setSelectedMethod(method);
    
    try {
      // Create payment intent
      const response = await fetch('/api/payments/createPaymentIntentV2', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          data: {
            attributes: {
              amount: Math.round(balance * 100), // Convert to centavos (Paymongo requires integer)
              payment_method_allowed: [method],
              payment_method_options: {
                card: {
                  request_three_d_secure: 'any'
                }
              },
              currency: 'PHP',
              description: `Payment for Receipt #${payment.receipt_number || 'Unknown'}`,
              statement_descriptor: 'Your Business Name'
            }
          }
        }),
      });

      const result = await response.json();
      
      if (method === 'card') {
        // For card payments, we need to create a payment method and attach it
        const paymentMethodResponse = await fetch('/api/payment/createpaymentmethod', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data: {
              attributes: {
                details: {
                  card_number: formData.cardNumber,
                  exp_month: parseInt(formData.expiryMonth),
                  exp_year: parseInt(formData.expiryYear),
                  cvc: formData.cvv,
                },
                billing: {
                  name: formData.cardHolder || formData.customerName,
                  email: formData.email,
                  phone: formData.phone,
                },
                type: "card",
              }
            }
          }),
        });
        
        const paymentMethodResult = await paymentMethodResponse.json();
        
        // Attach payment method to payment intent
        const attachResponse = await fetch('/api/payment/attachpayment', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            intentId: result.body.data.id,
            methodId: paymentMethodResult.body.data.id,
            clientKey: result.body.data.attributes.client_key
          }),
        });
        
        const attachResult = await attachResponse.json();
        
        // Handle 3DS if needed
        if (attachResult.body.data.attributes.status === 'awaiting_next_action') {
          window.open(attachResult.body.data.attributes.next_action.redirect.url, "_blank");
          // Set up a listener to check payment status
          listenToPayment(result.body.data.id, attachResult.body.data.attributes.client_key);
        } else if (attachResult.body.data.attributes.status === 'succeeded') {
          // Redirect to success page
          window.location.href = `/payment/success?payment_id=${payment.id}`;
        } else {
          // Redirect to failed page
          window.location.href = `/payment/failed?payment_id=${payment.id}&error_code=${attachResult.body?.data?.attributes?.last_payment_error?.code || 'unknown'}`;
        }
      } else if (method === 'gcash' || method === 'grabpay') {
        // Create source for e-wallets
        const sourceResponse = await fetch('/api/payments/createSource', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            data: {
              attributes: {
                amount: Math.round(balance * 100),
                redirect: {
                  success: `${window.location.origin}/payment/success?payment_id=${payment.id}&source_id=SOURCE_ID`,
                  failed: `${window.location.origin}/payment/failed?payment_id=${payment.id}&source_id=SOURCE_ID`
                },
                billing: {
                  name: formData.customerName,
                  phone: formData.phone,
                  email: formData.email || `customer-${payment.id}@example.com`
                },
                type: method,
                currency: 'PHP'
              }
            }
          }),
        });
        
        const sourceResult = await sourceResponse.json();
        const sourceId = sourceResult.body.data.id;
        
        // Replace SOURCE_ID placeholder with actual source ID
        const successUrl = sourceResult.body.data.attributes.redirect.checkout_url.replace('SOURCE_ID', sourceId);
        const failedUrl = sourceResult.body.data.attributes.redirect.failed.replace('SOURCE_ID', sourceId);
        
        // Redirect to checkout URL provided by Paymongo
        window.location.href = sourceResult.body.data.attributes.redirect.checkout_url;
      }
    } catch (error) {
      console.error('Payment initiation failed:', error);
      alert('Payment initiation failed. Please try again.');
      window.location.href = `/payment/failed?payment_id=${payment.id}&error_code=initialization_failed`;
    } finally {
      setIsLoading(false);
    }
  };

  // Function to listen for payment status updates
  const listenToPayment = async (paymentIntentId: string, clientKey: string) => {
    let attempts = 5;
    
    const checkStatus = async () => {
      if (attempts <= 0) return;
      
      try {
        const response = await fetch(
          `/api/payment/checkpayment?id=${paymentIntentId}&client_key=${clientKey}`
        );
        
        const result = await response.json();
        const status = result.body.data.attributes.status;
        
        if (status === 'succeeded') {
          window.location.href = `/payment/success?payment_id=${payment.id}`;
          return;
        } else if (result.body.data.attributes.last_payment_error) {
          window.location.href = `/payment/failed?payment_id=${payment.id}&error_code=${result.body.data.attributes.last_payment_error.code || 'unknown'}`;
          return;
        } else if (status === 'awaiting_payment_method' || status === 'processing') {
          // Continue polling
          attempts--;
          setTimeout(checkStatus, 3000);
        }
      } catch (error) {
        console.error('Error checking payment status:', error);
        attempts--;
        setTimeout(checkStatus, 3000);
      }
    };
    
    // Start checking
    setTimeout(checkStatus, 5000);
  };

  // If payment is already fully paid, don't show the button
  if (!hasBalance) {
    return null;
  }

  return (
    <div className="mt-6 rounded-lg border border-border bg-card p-5 text-card-foreground">
      <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
        <Zap className="h-4 w-4 text-primary" aria-hidden="true" />
        <h3 className="text-base font-semibold text-foreground">Payment Portal</h3>
      </div>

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
            <span className="font-clinical">Pay Now â€” â‚±{balance.toFixed(2)}</span>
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
              { id: 'card', label: 'Credit / Debit Card', icon: CreditCard },
              { id: 'gcash', label: 'GCash', icon: DollarSign },
              { id: 'grabpay', label: 'GrabPay', icon: DollarSign },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedMethod(id)}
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

              <div className="mb-5 space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-foreground">Customer Name</label>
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
                  <label className="mb-1 block text-xs font-medium text-foreground">Phone Number</label>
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
                  <label className="mb-1 block text-xs font-medium text-foreground">Email Address</label>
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
                <div className="mb-5 rounded-md border border-border bg-surface-subtle p-4">
                  <h4 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    Card Details
                  </h4>

                  <div className="space-y-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">Card Holder Name</label>
                      <input
                        type="text"
                        name="cardHolder"
                        value={formData.cardHolder}
                        onChange={handleInputChange}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        placeholder="Name on card"
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-foreground">Card Number</label>
                      <input
                        type="text"
                        name="cardNumber"
                        value={formData.cardNumber}
                        onChange={handleInputChange}
                        className="font-clinical h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        placeholder="XXXX XXXX XXXX XXXX"
                        maxLength={19}
                        required
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground">Month</label>
                        <input
                          type="text"
                          name="expiryMonth"
                          value={formData.expiryMonth}
                          onChange={handleInputChange}
                          className="font-clinical h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="MM"
                          maxLength={2}
                          required
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground">Year</label>
                        <input
                          type="text"
                          name="expiryYear"
                          value={formData.expiryYear}
                          onChange={handleInputChange}
                          className="font-clinical h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="YY"
                          maxLength={2}
                          required
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-xs font-medium text-foreground">CVV</label>
                        <input
                          type="text"
                          name="cvv"
                          value={formData.cvv}
                          onChange={handleInputChange}
                          className="font-clinical h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="123"
                          maxLength={4}
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>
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
                    <span>Complete Payment</span>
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
