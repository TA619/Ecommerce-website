import { useState } from 'react';
import { CheckCircle2, ShieldCheck, Truck, PackageCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';

const STATUS_STYLES = {
  pending: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
  confirmed: 'text-blue-300 border-blue-500/30 bg-blue-500/10',
  shipped: 'text-zinc-200 border-zinc-600 bg-zinc-800',
  delivered: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
  cancelled: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
};

const PAYMENT_LABELS = {
  pqc_mock: 'Express pay',
  cod: 'Cash on delivery',
  b2b_direct: 'B2B invoice',
  stripe: 'Card (Stripe)',
  direct: 'Direct',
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

  return (
    <div className="product-tile p-4 space-y-4" data-testid={`order-card-${order.id}`}>
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-zinc-100 font-mono">
              Order #{order.id.slice(0, 8)}
            </h3>
            {paymentLabel && (
              <span className="px-2 py-0.5 rounded-md text-xs text-zinc-400 border border-zinc-800 bg-zinc-900">
                {paymentLabel}
              </span>
            )}
          </div>
          <p className="text-zinc-400 text-xs">
            {partyLabel}: <span className="text-zinc-200 font-medium">{partyName}</span> ·{' '}
            {new Date(order.created_at).toLocaleDateString()}
          </p>
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-md text-xs font-medium border capitalize ${
            STATUS_STYLES[order.status] || STATUS_STYLES.pending
          }`}
          data-testid={`order-status-${order.id}`}
        >
          {order.status}
        </span>
      </div>

      <div className="border-t border-b border-zinc-800 py-3 space-y-2">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center text-sm">
            <span className="text-zinc-300">
              {item.product_name}{' '}
              <span className="text-zinc-500 font-mono tabular-nums">×{item.quantity}</span>
            </span>
            <span className="font-mono tabular-nums text-zinc-200">
              ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs text-zinc-400 block">Total</span>
          <span
            className="text-lg font-semibold font-mono tabular-nums text-zinc-100"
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
              className="h-8 border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-medium transition-colors duration-150"
              data-testid={`verify-receipt-${order.id}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-zinc-400" />
              {verifying ? 'Verifying...' : 'Verify receipt'}
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'confirmed' && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'shipped')}
              className="h-8 bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors duration-150"
              data-testid={`ship-order-${order.id}`}
            >
              <Truck className="w-3.5 h-3.5 mr-1.5" />
              Mark shipped
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'shipped' && (
            <Button
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'delivered')}
              className="h-8 bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors duration-150"
              data-testid={`deliver-order-${order.id}`}
            >
              <PackageCheck className="w-3.5 h-3.5 mr-1.5" />
              Mark delivered
            </Button>
          )}

          {canUpdateStatus &&
            onUpdateStatus &&
            (order.status === 'pending' || order.status === 'confirmed') && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => onUpdateStatus(order.id, 'cancelled')}
                className="h-8 text-zinc-400 hover:text-rose-300 hover:bg-zinc-800 font-medium transition-colors duration-150"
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
          className="rounded-md bg-zinc-900 border border-zinc-800 p-3 text-xs space-y-1"
          data-testid={`receipt-verified-banner-${order.id}`}
        >
          <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {receiptResult.signature_valid
              ? 'Digital receipt verified'
              : 'Receipt verification failed'}
          </div>
          {receiptResult.decrypted_envelope && (
            <p className="text-zinc-400 font-mono tabular-nums truncate">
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
