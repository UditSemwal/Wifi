import { Download } from 'lucide-react';
import { api } from '../api/client.js';
import { useToast } from '../context/ToastContext.jsx';
import { today } from '../utils/format.js';
import { Button } from './ui.jsx';
import { useSubmit } from './useSubmit.js';

// name: "customers" or "payments"
export function ExportButton({ name, params }) {
  const toast = useToast();
  const { submit, busy } = useSubmit(async () => {
    try {
      await api.download(`/export/${name}.csv`, `netbill-${name}-${today()}.csv`, params);
      toast('CSV downloaded');
    } catch (error) {
      toast(error.message, 'error');
    }
  });

  return (
    <Button variant="outline" onClick={submit} disabled={busy}>
      <Download size={20} aria-hidden="true" />
      {busy ? 'Preparing…' : 'CSV'}
      <span className="sr-only">Download {name}</span>
    </Button>
  );
}
