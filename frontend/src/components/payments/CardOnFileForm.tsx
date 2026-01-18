'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
} from '@stripe/react-stripe-js';
import { CreditCard, Lock, AlertTriangle, CheckCircle } from 'lucide-react';
import { getStripe } from '@/lib/stripe';
import { useAuth } from '@/hooks/useAuth';

interface CardOnFileFormProps {
  onSuccess: (paymentMethodId: string) => void;
  onError: (error: string) => void;
  clientSecret?: string;
}

// Stripe Elements appearance
const cardElementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: '#e2e8f0',
      fontFamily: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, sans-serif',
      '::placeholder': {
        color: '#64748b',
      },
      iconColor: '#00d4ff',
    },
    invalid: {
      color: '#f87171',
      iconColor: '#f87171',
    },
  },
  hidePostalCode: false,
};

function CardForm({ onSuccess, onError, clientSecret }: CardOnFileFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardComplete, setCardComplete] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements || !clientSecret) {
      onError('Payment system not ready. Please try again.');
      return;
    }

    setIsProcessing(true);
    setCardError(null);

    try {
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        throw new Error('Card element not found');
      }

      // Confirm the setup intent with the card element
      const { setupIntent, error } = await stripe.confirmCardSetup(clientSecret, {
        payment_method: {
          card: cardElement,
        },
      });

      if (error) {
        setCardError(error.message || 'Card setup failed');
        onError(error.message || 'Card setup failed');
        return;
      }

      if (setupIntent?.payment_method) {
        // Success! Pass the payment method ID back
        onSuccess(setupIntent.payment_method as string);
      } else {
        throw new Error('No payment method returned');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'An error occurred';
      setCardError(message);
      onError(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCardChange = (event: any) => {
    setCardComplete(event.complete);
    if (event.error) {
      setCardError(event.error.message);
    } else {
      setCardError(null);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Card Element Container */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-sm text-slate-400">
          <CreditCard className="w-4 h-4" />
          Card Details
        </label>
        <div className="relative">
          <div className="p-4 bg-slate-800/50 border border-slate-700 rounded-xl focus-within:border-cyan-500/50 transition-colors">
            <CardElement
              options={cardElementOptions}
              onChange={handleCardChange}
            />
          </div>
          {/* Lock icon */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <Lock className="w-4 h-4 text-slate-500" />
          </div>
        </div>
      </div>

      {/* Error Display */}
      {cardError && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg"
        >
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span className="text-sm text-red-400">{cardError}</span>
        </motion.div>
      )}

      {/* Security Notice */}
      <div className="flex items-start gap-2 p-3 bg-slate-800/30 rounded-lg">
        <Lock className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
        <div className="text-xs text-slate-400">
          <p className="font-medium text-slate-300 mb-1">Secure Card Storage</p>
          <p>
            Your card is securely stored by Stripe. We never see or store your full card number.
            This card will only be charged if we successfully reduce your medical bill.
          </p>
        </div>
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={!stripe || isProcessing || !cardComplete}
        className="w-full py-3 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:from-slate-600 disabled:to-slate-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
      >
        {isProcessing ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Processing...
          </>
        ) : cardComplete ? (
          <>
            <CheckCircle className="w-5 h-5" />
            Save Card
          </>
        ) : (
          <>
            <CreditCard className="w-5 h-5" />
            Enter Card Details
          </>
        )}
      </button>
    </form>
  );
}

interface CardOnFileFormWrapperProps {
  onSuccess: (paymentMethodId: string) => void;
  onError: (error: string) => void;
}

export function CardOnFileForm({ onSuccess, onError }: CardOnFileFormWrapperProps) {
  const { token } = useAuth();
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const stripePromise = getStripe();

  // Fetch setup intent on mount
  useEffect(() => {
    async function createSetupIntent() {
      if (!token) {
        setError('Please log in to continue');
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/payments/setup-intent`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to create setup intent');
        }

        const data = await response.json();
        setClientSecret(data.client_secret);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to initialize payment';
        setError(message);
        onError(message);
      } finally {
        setIsLoading(false);
      }
    }

    createSetupIntent();
  }, [token, onError]);

  // Save payment method after successful setup
  const handleSuccess = async (paymentMethodId: string) => {
    if (!token) return;

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/payments/payment-methods`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ payment_method_id: paymentMethodId }),
      });

      if (!response.ok) {
        throw new Error('Failed to save payment method');
      }

      onSuccess(paymentMethodId);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save card';
      onError(message);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-8 h-8 border-2 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
        <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
        <span className="text-red-400">{error}</span>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="flex items-center gap-2 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
        <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
        <span className="text-yellow-400">Unable to initialize payment system. Please try again.</span>
      </div>
    );
  }

  return (
    <Elements stripe={stripePromise} options={{ clientSecret }}>
      <CardForm
        onSuccess={handleSuccess}
        onError={onError}
        clientSecret={clientSecret}
      />
    </Elements>
  );
}
