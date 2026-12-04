import { useEffect, useState } from 'react';
import { ShieldCheck, Lock, KeyRound } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const PqcBadge = () => {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/security/pqc-info')
      .then((res) => {
        if (active) setInfo(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:text-emerald-200 gap-2"
          data-testid="pqc-status-badge"
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline font-mono text-xs">ML-KEM-768 • ML-DSA-65</span>
          <span className="sm:hidden font-mono text-xs">PQC</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-slate-900 border-slate-700 max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            Post-Quantum Security Active
          </DialogTitle>
        </DialogHeader>
        {info ? (
          <div className="space-y-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold text-emerald-300">
                  <Lock className="w-4 h-4" />
                  {info.kem.algorithm} ({info.kem.standard})
                </span>
                <span className="font-mono text-xs text-slate-400">
                  fp:{info.kem.public_key_fingerprint}
                </span>
              </div>
              <p className="text-slate-300 text-xs">
                Envelope Cipher: {info.kem.symmetric_cipher} • Public Key: {info.kem.public_key_bytes} B
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 font-semibold text-sky-300">
                  <KeyRound className="w-4 h-4" />
                  {info.signature.algorithm} ({info.signature.standard})
                </span>
                <span className="font-mono text-xs text-slate-400">
                  fp:{info.signature.public_key_fingerprint}
                </span>
              </div>
              <p className="text-slate-300 text-xs">
                Signs all {info.signature.token_format} tokens &amp; order receipts ({info.signature.signature_bytes} B sig)
              </p>
            </div>
          </div>
        ) : (
          <p className="text-slate-400 text-sm">Loading PQC parameters...</p>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PqcBadge;
