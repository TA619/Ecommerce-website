import { useState } from 'react';
import { CheckCircle2, ShieldCheck, Truck, PackageCheck, XCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

const STATUS_STYLES = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  confirmed: 'bg-zinc-100 text-zinc-800 border-zinc-300',
  shipped: 'bg-sky-50 text-sky-800 border-sky-200',
  delivered: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-800 border-rose-200',
};

const PAYMENT_LABELS = {
  pqc_mock: 'Express Pay',
  cod: 'Cash on Delivery',
  b2b_direct: 'B2B Invoice',
  stripe: 'Card (Stripe)',
  direct: 'Direct',
};

const STEPS = [
  { key: 'confirmed', label: 'Confirmed', icon: Clock },
  { key: 'shipped', label: 'In Transit', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: PackageCheck },
];

const STEP_INDEX = {
  pending: 0,
  confirmed: 0,
  shipped: 1,
  delivered: 2,
};

const OrderCard = ({
  order,
  partyLabel,
  partyName,
  canUpdateStatus = false,
  onUpdateStatus,
}) => {
  const [verifying, setVerifying] = useState(false);
  const [receiptResult, setReceiptResult] = useState(null);

  const handleVerifyReceipt = async () => {
    setVerifying(true);
    try {
      const res = await api.post(`/security/pqc-verify-order/${order.id}`);
      setReceiptResult(res.data);
      if (res.data.signature_valid) {
        toast.success('Digital receipt verified');
      } else {
        toast.error('Receipt verification failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to verify receipt');
    } finally {
      setVerifying(false);
    }
  };

  const paymentLabel = PAYMENT_LABELS[order.payment_method] || order.payment_method;
  const activeStep = STEP_INDEX[order.status] ?? 0;

  return (
    <div className="editorial-card p-5 space-y-4" data-testid={`order-card-${order.id}`}>
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-zinc-950 font-mono">
              Order #{order.id.slice(0, 8)}
            </h3>
            {paymentLabel && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium text-zinc-600 border border-[#E6E4DF] bg-[#F8F7F4]">
                {paymentLabel}
              </span>
            )}
          </div>
          <p className="text-zinc-500 text-xs mt-1">
            {partyLabel}: <span className="text-zinc-900 font-medium">{partyName}</span> ·{' '}
            {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
            STATUS_STYLES[order.status] || STATUS_STYLES.pending
          }`}
          data-testid={`order-status-${order.id}`}
        >
          {order.status}
        </span>
      </div>

      {/* Fulfillment Progress */}
      {order.status !== 'cancelled' ? (
        <div className="rounded-lg bg-[#F8F7F4] border border-[#EAE7E0] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const reached = idx <= activeStep;
              return (
                <div key={step.key} className="flex items-center flex-1 last:flex-none">
                  <div className="flex items-center gap-1.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center border ${
                        reached
                          ? 'bg-zinc-900 border-zinc-900 text-white'
                          : 'bg-white border-zinc-300 text-zinc-400'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        reached ? 'text-zinc-900' : 'text-zinc-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 rounded-full ${
                        idx < activeStep ? 'bg-zinc-900' : 'bg-zinc-200'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" />
          This order was cancelled.
        </div>
      )}

      {/* Items */}
      <div className="rounded-lg border border-[#EAE7E0] divide-y divide-[#EFECE6]">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center px-3.5 py-2.5 text-sm">
            <span className="text-zinc-700">
              {item.product_name}{' '}
              <span className="text-zinc-400 font-mono tabular-nums">×{item.quantity}</span>
            </span>
            <span className="font-mono tabular-nums text-zinc-950 font-medium">
              ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <span className="text-[11px] text-zinc-500 block">Order Total</span>
          <span
            className="text-xl font-bold font-mono tabular-nums text-zinc-950"
            data-testid={`order-total-${order.id}`}
          >
            ${Number(order.total_amount).toFixed(2)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {order.pqc_receipt_signature && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleVerifyReceipt}
              disabled={verifying}
              className="h-8 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800"
              data-testid={`verify-receipt-${order.id}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-emerald-700" />
              {verifying ? 'Verifying...' : 'Verify Receipt'}
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'confirmed' && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'shipped')}
              className="h-8 bg-zinc-900 hover:bg-zinc-800 text-white"
              data-testid={`ship-order-${order.id}`}
            >
              <Truck className="w-3.5 h-3.5 mr-1.5" />
              Mark Shipped
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'shipped' && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'delivered')}
              className="h-8 bg-emerald-700 hover:bg-emerald-600 text-white"
              data-testid={`deliver-order-${order.id}`}
            >
              <PackageCheck className="w-3.5 h-3.5 mr-1.5" />
              Mark Delivered
            </Button>
          )}

          {canUpdateStatus &&
            onUpdateStatus &&
            (order.status === 'pending' || order.status === 'confirmed') && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onUpdateStatus(order.id, 'cancelled')}
                className="h-8 text-zinc-500 hover:text-rose-700 hover:bg-rose-50"
                data-testid={`cancel-order-${order.id}`}
              >
                <XCircle className="w-3.5 h-3.5 mr-1" />
                Cancel
              </Button>
            )}
        </div>
      </div>

      {receiptResult && (
        <div
          className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-1"
          data-testid={`receipt-verified-banner-${order.id}`}
        >
          <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            {receiptResult.signature_valid
              ? 'Authentic Digital Receipt Verified'
              : 'Receipt Verification Failed'}
          </div>
          {receiptResult.decrypted_envelope && (
            <p className="text-emerald-900/80 font-mono tabular-nums truncate">
              Verified total: ${Number(receiptResult.decrypted_envelope.total_amount).toFixed(2)} ·
              Buyer: {receiptResult.decrypted_envelope.buyer_name}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default OrderCard;
