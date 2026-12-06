import React, { useState } from 'react';
import { Check, Loader2, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import api from '../lib/api';
import { Button } from './ui/button';

const STATUS_BADGE = {
  pending: 'bg-muted text-foreground',
  confirmed: 'bg-muted text-foreground',
  paid: 'bg-muted text-foreground',
  shipped: 'bg-muted text-foreground',
  delivered: 'bg-primary text-primary-foreground',
  cancelled: 'bg-destructive/15 text-destructive',
};

const STEP_INDEX = {
  pending: 1,
  confirmed: 1,
  paid: 1,
  shipped: 2,
  delivered: 3,
  cancelled: 0,
};

export const OrderCard = ({
  order,
  partyLabel,
  partyName,
  canUpdateStatus = false,
  onUpdateStatus,
}) => {
  const [verifying, setVerifying] = useState(false);
  const [verifiedInfo, setVerifiedInfo] = useState(null);

  const handleVerifyReceipt = async () => {
    setVerifying(true);
    try {
      const res = await api.post(`/security/pqc-verify-order/${order.id}`);
      setVerifiedInfo(res.data);
      toast.success('Authentic Digital Receipt Verified');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not verify digital receipt');
    } finally {
      setVerifying(false);
    }
  };

  const progress = STEP_INDEX[order.status] ?? 1;
  const isCancelled = order.status === 'cancelled';

  return (
    <div
      className="minimal-card p-5 space-y-4"
      data-testid={`order-card-${order.id}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs text-muted-foreground">
              #{order.id?.slice(0, 8)}
            </span>
            <span
              data-testid={`order-status-${order.id}`}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                STATUS_BADGE[order.status] || 'bg-muted text-foreground'
              }`}
            >
              {order.status}
            </span>
          </div>
          <p className="text-sm font-medium text-foreground">
            {partyLabel}: <span className="font-normal text-muted-foreground">{partyName || 'Partner'}</span>
          </p>
        </div>

        <div className="text-right">
          <p
            data-testid={`order-total-${order.id}`}
            className="text-base font-semibold tabular-nums text-foreground"
          >
            ${Number(order.total_amount || 0).toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground">
            {order.created_at ? new Date(order.created_at).toLocaleDateString() : ''}
          </p>
        </div>
      </div>

      {!isCancelled && (
        <div className="space-y-1.5">
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((step) => (
              <div
                key={step}
                className={`h-1 rounded-full transition-colors ${
                  progress >= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span className={progress >= 1 ? 'text-foreground font-medium' : ''}>Confirmed</span>
            <span className={progress >= 2 ? 'text-foreground font-medium' : ''}>In Transit</span>
            <span className={progress >= 3 ? 'text-foreground font-medium' : ''}>Delivered</span>
          </div>
        </div>
      )}

      {Array.isArray(order.items) && order.items.length > 0 && (
        <div className="divide-y divide-border border-t border-b border-border py-1">
          {order.items.map((item, idx) => (
            <div
              key={`${item.product_id || idx}`}
              className="flex items-center justify-between py-2 text-sm"
            >
              <span className="text-foreground">
                {item.product_name || item.name || 'Item'}{' '}
                <span className="text-muted-foreground">× {item.quantity}</span>
              </span>
              <span className="tabular-nums text-muted-foreground">
                ${Number((item.unit_price || item.price || 0) * (item.quantity || 1)).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}

      {verifiedInfo && (
        <div
          data-testid={`receipt-verified-banner-${order.id}`}
          className="flex items-center gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs text-foreground"
        >
          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>Authentic Digital Receipt Verified</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleVerifyReceipt}
          disabled={verifying}
          data-testid={`verify-receipt-${order.id}`}
          className="h-8 gap-1.5 text-xs"
        >
          {verifying ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <ShieldCheck className="h-3.5 w-3.5" />
          )}
          Verify Receipt
        </Button>

        {canUpdateStatus && onUpdateStatus && !isCancelled && order.status !== 'delivered' && (
          <div className="flex items-center gap-2">
            {(order.status === 'pending' || order.status === 'confirmed' || order.status === 'paid') && (
              <Button
                type="button"
                size="sm"
                onClick={() => onUpdateStatus(order.id, 'shipped')}
                data-testid={`ship-order-${order.id}`}
                className="h-8 text-xs"
              >
                Mark Shipped
              </Button>
            )}
            {order.status === 'shipped' && (
              <Button
                type="button"
                size="sm"
                onClick={() => onUpdateStatus(order.id, 'delivered')}
                data-testid={`deliver-order-${order.id}`}
                className="h-8 text-xs"
              >
                Mark Delivered
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onUpdateStatus(order.id, 'cancelled')}
              data-testid={`cancel-order-${order.id}`}
              className="h-8 text-xs text-destructive hover:text-destructive"
            >
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderCard;
