import { useState } from 'react';
import { CheckCircle2, ShieldCheck, Truck, PackageCheck, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const STATUS_STYLES = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  confirmed: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  shipped: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const OrderCard = ({
  order,
  partyLabel,
  partyName,
  canUpdateStatus = false,
  onUpdateStatus,
  accentClass = 'text-sky-400',
}) => {
  const [verifying, setVerifying] = useState(false);
  const [pqcResult, setPqcResult] = useState(null);

  const handleVerifyPqc = async () => {
    setVerifying(true);
    try {
      const res = await api.post(`/security/pqc-verify-order/${order.id}`);
      setPqcResult(res.data);
      if (res.data.signature_valid) {
        toast.success('ML-DSA-65 signature verified & ML-KEM-768 envelope decrypted');
      } else {
        toast.error('PQC signature verification failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to verify PQC receipt');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="product-tile p-5 space-y-4" data-testid={`order-card-${order.id}`}>
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="text-base font-bold text-white font-mono">
              #{order.id.slice(0, 8)}
            </h3>
            {order.payment_method && (
              <Badge variant="secondary" className="text-[11px] uppercase tracking-wide bg-slate-800 text-slate-300">
                {order.payment_method}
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
          className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${
            STATUS_STYLES[order.status] || STATUS_STYLES.pending
          }`}
          data-testid={`order-status-${order.id}`}
        >
          {order.status}
        </span>
      </div>

      <div className="bg-slate-900/60 rounded-xl p-3 space-y-2 border border-slate-800">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center text-sm">
            <span className="text-slate-300">
              {item.product_name}{' '}
              <span className="text-slate-500 font-mono">×{item.quantity}</span>
            </span>
            <span className={`font-mono font-medium ${accentClass}`}>
              ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-800/80">
        <div>
          <span className="text-xs text-slate-400 uppercase tracking-wider block">Total</span>
          <span
            className={`text-xl font-bold font-mono ${accentClass}`}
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
              onClick={handleVerifyPqc}
              disabled={verifying}
              className="border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
              data-testid={`verify-pqc-${order.id}`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />
              {verifying ? 'Verifying...' : 'Verify PQC'}
            </Button>
          )}

          {canUpdateStatus && onUpdateStatus && order.status === 'confirmed' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onUpdateStatus(order.id, 'shipped')}
              className="border-violet-500/40 text-violet-300 hover:bg-violet-500/15"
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
              className="border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/15"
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

      {pqcResult && (
        <div
          className="rounded-lg bg-emerald-950/40 border border-emerald-500/30 p-3 text-xs space-y-1"
          data-testid={`pqc-verified-banner-${order.id}`}
        >
          <div className="flex items-center gap-1.5 text-emerald-300 font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            {pqcResult.signature_valid
              ? 'Receipt Authentic (ML-DSA-65) & Envelope Decrypted (ML-KEM-768)'
              : 'Signature Check Failed'}
          </div>
          {pqcResult.decrypted_envelope && (
            <p className="text-slate-400 font-mono truncate">
              Decrypted total: ${Number(pqcResult.decrypted_envelope.total_amount).toFixed(2)} • Buyer:{' '}
              {pqcResult.decrypted_envelope.buyer_name}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default OrderCard;
