import { useState } from 'react';
import { CheckCircle2, ShieldCheck, Truck, PackageCheck, XCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

const STATUS_STYLES = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  confirmed: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  shipped: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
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
    <div className="product-tile p-5 space-y-4" data-testid={`order-card-${order.id}`}>
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white font-mono">
              Order #{order.id.slice(0, 8)}
            </h3>
            {paymentLabel && (
              <span className="px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-300 border border-white/10 bg-white/[0.04]">
                {paymentLabel}
              </span>
            )}
          </div>
          <p className="text-slate-400 text-xs mt-1">
            {partyLabel}: <span className="text-slate-100 font-medium">{partyName}</span> ·{' '}
            {new Date(order.created_at).toLocaleString()}
          </p>
        </div>

        <span
          className={`px-2.5 py-1 rounded-full text-xs font-medium border capitalize ${
            STATUS_STYLES[order.status] || STATUS_STYLES.pending
          }`}
          data-testid={`order-status-${order.id}`}
        >
          {order.status}
        </span>
      </div>

      {/* Visual Fulfillment Progress */}
      {order.status !== 'cancelled' ? (
        <div className="rounded-xl bg-black/25 border border-white/[0.06] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const reached = idx <= activeStep;
              return (
                <div key={step.key} className="flex items-center flex-1 last:flex-none">
                  <div className="flex items-center gap-1.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center border text-xs ${
                        reached
                          ? 'bg-blue-600/20 border-blue-500/50 text-blue-300'
                          : 'bg-white/[0.03] border-white/10 text-slate-500'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        reached ? 'text-slate-200' : 'text-slate-500'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 mx-2 rounded-full ${
                        idx < activeStep ? 'bg-blue-500/70' : 'bg-white/10'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl bg-rose-950/30 border border-rose-500/25 px-3.5 py-2.5 text-xs text-rose-300 flex items-center gap-2">
          <XCircle className="w-4 h-4 shrink-0" />
          This order was cancelled.
        </div>
      )}

      {/* Items */}
      <div className="rounded-xl bg-white/[0.02] border border-white/[0.06] divide-y divide-white/[0.06]">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center px-3.5 py-2.5 text-sm">
            <span className="text-slate-300">
              {item.product_name}{' '}
              <span className="text-slate-500 font-mono tabular-nums">×{item.quantity}</span>
            </span>
            <span className="font-mono tabular-nums text-slate-100 font-medium">
              ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <span className="text-[11px] text-slate-400 block">Order Total</span>
          <span
            className="text-xl font-bold font-mono tabular-nums text-white"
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
              className="h-8 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300"
              data-testid={`verify-receipt-${order.id}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
              {verifying ? 'Verifying...' : 'Verify Receipt'}
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'confirmed' && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'shipped')}
              className="h-8 bg-blue-600 hover:bg-blue-500 text-white"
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
              className="h-8 bg-emerald-600 hover:bg-emerald-500 text-white"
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
                className="h-8 text-slate-400 hover:text-rose-300 hover:bg-rose-500/10"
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
          className="rounded-xl bg-emerald-950/35 border border-emerald-500/30 p-3 text-xs space-y-1"
          data-testid={`receipt-verified-banner-${order.id}`}
        >
          <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            {receiptResult.signature_valid
              ? 'Authentic Digital Receipt Verified'
              : 'Receipt Verification Failed'}
          </div>
          {receiptResult.decrypted_envelope && (
            <p className="text-slate-300 font-mono tabular-nums truncate">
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
