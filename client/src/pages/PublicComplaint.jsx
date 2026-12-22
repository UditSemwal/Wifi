import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { SlowNotice } from '../components/Layout.jsx';
import { Button, Field, FormError } from '../components/ui.jsx';
import { useSubmit } from '../components/useSubmit.js';
import { BUSINESS_NAME } from '../utils/business.js';

// Opened by customers from a shared link. No login, and no customer data shown.
export function PublicComplaint() {
  const [phone, setPhone] = useState('');
  const [description, setDescription] = useState('');
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = `Complaint, ${BUSINESS_NAME}`;
    return () => {
      document.title = 'NetBill';
    };
  }, []);

  const { submit, busy, fields, message } = useSubmit(async () => {
    await api.post('/public/complaints', { phone, description });
    setSent(true);
  });

  return (
    <div className="min-h-dvh bg-white">
      <SlowNotice />
      <header className="bg-ink px-5 py-4 text-white">
        <p className="mx-auto max-w-md text-xl font-bold break-words">{BUSINESS_NAME}</p>
      </header>
      <main className="mx-auto max-w-md px-5 py-8">
        {sent ? (
          <div role="status">
            <h1 className="text-[28px] leading-tight font-semibold text-green">Complaint bhej di gayi</h1>
            <p className="mt-3">
              Aapne ye number diya hai: <strong className="break-words">{phone}</strong>
            </p>
            <p className="mt-3">
              Agar ye number hamare paas registered hai, to hum isi par call karenge. Number galat hai to complaint dobara
              bhejein.
            </p>
            <Button variant="outline" className="mt-6 w-full" onClick={() => setSent(false)}>
              Number ya problem badlein
            </Button>
          </div>
        ) : (
          <>
            <h1 className="text-[28px] leading-tight font-semibold">Internet mein problem hai?</h1>
            <p className="mt-2 mb-6 text-soft">Neeche details bharein. Hum aapko call karenge.</p>
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field
                label="Mobile number"
                hint="Wahi number jo connection lete waqt diya tha."
                error={fields.phone && '10 digit ka sahi mobile number likhein.'}
              >
                {(props) => (
                  <input
                    {...props}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                )}
              </Field>
              <Field label="Kya problem hai?" hint="Jaise: subah se net band hai." error={fields.description}>
                {(props) => (
                  <textarea
                    {...props}
                    rows={4}
                    maxLength={500}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                )}
              </Field>
              <FormError message={message} />
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Bhej rahe hain…' : 'Complaint bhejein'}
              </Button>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
