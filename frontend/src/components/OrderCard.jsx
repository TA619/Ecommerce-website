import { useState } from 'react';
import { CheckCircle2, ShieldCheck, Truck, PackageCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const STATUS_STYLES = {
  pending: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  confirmed: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
  shipped: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',
  delivered: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  cancelled: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
};

const PAYMENT_LABELS = {
  pqc_mock: 'Express Pay',
  cod: 'Cash on Delivery',
  b2b_direct: 'B2B Invoice',
  stripe: 'Card (Stripe)',
  direct: 'Direct',
};

const OrderCard = ({
  order,
  partyLabel,
  partyName,
  canUpdateStatus = false,
  onUpdateStatus,
  accentClass = 'text-blue-400',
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

  return (
    <div className="product-tile p-5 space-y-4" data-testid={`order-card-${order.id}`}>
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-white font-mono">
              Order #{order.id.slice(0, 8)}
            </h3>
            {paymentLabel && (
              <Badge
                variant="secondary"
                className="text-[11px] font-medium bg-white/[0.06] text-slate-300 border border-white/10"
              >
                {paymentLabel}
              </Badge>
            )}
          </div>
          <p className="text-slate-300 text-sm mt-1">
            {partyLabel}: <span className="font-medium text-white">{partyName}</span>
          </p>
          <p className="text-slate-500 text-xs mt-0.5">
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

      <div className="bg-black/25 rounded-lg p-3 space-y-2 border border-white/5">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center text-sm">
            <span className="text-slate-300">
              {item.product_name}{' '}
              <span className="text-slate-500 font-mono">×{item.quantity}</span>
            </span>
            <span className={`font-mono tabular-nums font-medium ${accentClass}`}>
              ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
        <div>
          <span className="text-[11px] text-slate-400 uppercase tracking-wider block">Total</span>
          <span
            className={`text-lg font-bold font-mono tabular-nums ${accentClass}`}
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
              className="border-emerald-500/25 bg-emerald-500/5 text-emerald-300 hover:bg-emerald-500/15"
              data-testid={`verify-receipt-${order.id}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
              {verifying ? 'Verifying...' : 'Verify Receipt'}
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'confirmed' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onUpdateStatus(order.id, 'shipped')}
              className="border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/15"
              data-testid={`ship-order-${order.id}`}
            >
              <Truck className="w-3.5 h-3.5 mr-1.5" />
              Mark Shipped
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'shipped' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onUpdateStatus(order.id, 'delivered')}
              className="border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/15"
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
                className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10"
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
          className="rounded-lg bg-emerald-950/35 border border-emerald-500/25 p-3 text-xs space-y-1"
          data-testid={`receipt-verified-banner-${order.id}`}
        >
          <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            {receiptResult.signature_valid
              ? 'Authentic Digital Receipt Verified'
              : 'Receipt Verification Failed'}
          </div>
          {receiptResult.decrypted_envelope && (
            <p className="text-slate-400 font-mono truncate">
              Verified total: ${Number(receiptResult.decrypted_envelope.total_amount).toFixed(2)} •
              Buyer: {receiptResult.decrypted_envelope.buyer_name}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default OrderCard;
