import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api } from '../api/client.js';
import { useApi } from '../api/useApi.js';
import { CopyButton } from '../components/CopyButton.jsx';
import { SlowNotice } from '../components/Layout.jsx';
import { QrCode } from '../components/QrCode.jsx';
import { Button, buttonClass, Field, FormError } from '../components/ui.jsx';
import { useSubmit } from '../components/useSubmit.js';
import { BUSINESS_NAME } from '../utils/business.js';
import { formatDate, formatMoney } from '../utils/format.js';
import { upiLink } from '../utils/upi.js';
import { paidLink } from '../utils/whatsapp.js';

// UPI apps allow at most this much from a QR picked from the gallery (personal IDs).
const GALLERY_QR_LIMIT = 2000;

// A customer's own bill page, opened from their private link.
export function PublicPay() {
  const { token } = useParams();
  const state = useApi(`/public/pay/${encodeURIComponent(token)}`);
  const bill = state.data;

  useEffect(() => {
    document.title = `WiFi bill, ${BUSINESS_NAME}`;
    return () => {
      document.title = 'NetBill';
    };
  }, []);

  return (
    <div className="min-h-dvh bg-white">
      <SlowNotice />
      <header className="bg-ink px-5 py-4 text-white">
        <p className="mx-auto max-w-md text-xl font-bold break-words">{BUSINESS_NAME}</p>
      </header>
      <main className="mx-auto max-w-md px-5 py-8">
        {!bill && !state.error && <p className="text-soft">Bill khul raha hai…</p>}
        {!bill && state.error && (
          <>
            <p role="alert">{state.error.message}</p>
            <Button variant="outline" className="mt-4" onClick={state.reload}>
              Dobara try karein
            </Button>
          </>
        )}
        {bill && <Bill bill={bill} token={token} onSent={state.reload} />}
      </main>
    </div>
  );
}

function Bill({ bill, token, onSent }) {
  const claim = bill.latest_claim;
  return (
    <>
      <h1 className="text-[28px] leading-tight font-semibold break-words">Namaste {bill.name} ji</h1>
      <p className="mt-2 text-soft">
        {bill.plan?.name}, {bill.plan?.speed_mbps} Mbps, {formatMoney(bill.monthly_price)} har mahine
      </p>

      {claim?.status === 'pending' ? (
        <Waiting bill={bill} claim={claim} />
      ) : (
        <>
          <DueLine bill={bill} />
          {claim?.status === 'rejected' && (
            <p className="mt-4 border-l-4 border-orange bg-[#fff3ec] px-3 py-2">
              Pichhli payment (UTR {claim.utr}) confirm nahi hui. Paise kat gaye hain to humein call karein, dobara pay na
              karein.
            </p>
          )}
          <PayForm bill={bill} token={token} onSent={onSent} />
        </>
      )}
    </>
  );
}

function DueLine({ bill }) {
  const date = formatDate(bill.next_due_date);
  if (bill.status !== 'active') return null;
  if (bill.days_until_due > 3) {
    return <p className="mt-4 font-medium text-green">Abhi kuch baaki nahi hai. Agli due date {date} hai.</p>;
  }
  return (
    <p className={`mt-4 font-medium ${bill.days_until_due < 0 ? 'text-orange' : 'text-blue'}`}>
      {formatMoney(bill.amount_due)} baaki hai{bill.months_due > 1 && ` (${bill.months_due} mahine)`}. Due date {date}
      {bill.days_until_due < 0 && ' thi'}.
    </p>
  );
}

function Waiting({ bill, claim }) {
  return (
    <div role="status" className="mt-6">
      <h2 className="text-xl font-semibold text-green">Payment ki jaankari mil gayi</h2>
      <p className="mt-2">
        {formatMoney(claim.amount)}, UTR {claim.utr}. Hum bank mein check karke confirm karenge. Dobara pay na karein.
      </p>
      {bill.owner_whatsapp && (
        <>
          <p className="mt-4">Jaldi confirm karwane ke liye WhatsApp par bhi bata dein:</p>
          <a
            href={paidLink({ ownerPhone: bill.owner_whatsapp, name: bill.name, amount: claim.amount, utr: claim.utr })}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass('whatsapp')} mt-3 w-full`}
          >
            WhatsApp par batayein
          </a>
        </>
      )}
    </div>
  );
}

function PayForm({ bill, token, onSent }) {
  const [months, setMonths] = useState(Math.min(bill.months_due, 12));
  const [utr, setUtr] = useState('');
  const amount = Math.round(bill.monthly_price * months * 100) / 100;

  const { submit, busy, fields, message } = useSubmit(async () => {
    await api.post(`/public/pay/${encodeURIComponent(token)}/claims`, { months, utr });
    onSent();
  });

  if (bill.status !== 'active') {
    return <p className="mt-6">Aapka connection abhi band hai. Chalu karwane ke liye humein call karein.</p>;
  }
  if (!bill.upi_id) {
    return <p className="mt-6">Online payment abhi chalu nahi hai. Kripya humse sampark karein.</p>;
  }

  const link = upiLink({ upiId: bill.upi_id, upiName: bill.upi_name, amount });

  return (
    <>
      <section className="mt-6">
        <h2 className="text-xl font-semibold">1. UPI se pay karein</h2>
        <div className="mt-3">
          <Field label="Kitne mahine ka?">
            {(props) => (
              <select {...props} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i === 0 ? '1 mahina' : `${i + 1} mahine`}, {formatMoney(bill.monthly_price * (i + 1))}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        {bill.pay_button && (
          <a href={link} className={`${buttonClass('primary')} mt-4 w-full`}>
            {formatMoney(amount)} UPI app se pay karein
          </a>
        )}

        <div className="mt-4 rounded-md bg-ground px-4 py-4">
          <p className="text-soft">Is UPI ID par {formatMoney(amount)} bhejein:</p>
          <p className="mt-1 text-xl font-semibold break-all">{bill.upi_id}</p>
          {bill.upi_name && <p className="text-[15px] text-soft">Naam: {bill.upi_name}</p>}
          <div className="mt-3 grid">
            <CopyButton
              text={bill.upi_id}
              variant={bill.pay_button ? 'outline' : 'primary'}
              label="UPI ID copy karein"
              done="Copy ho gayi, ab UPI app kholein"
            />
          </div>
          <p className="mt-3 text-[15px] text-soft">
            UPI app mein &quot;Pay to UPI ID&quot; chunein, ye ID paste karein aur {formatMoney(amount)} bhejein.
          </p>
        </div>

        <p className="mt-6 font-medium">Ya doosre phone se ye QR scan karein:</p>
        <div className="mx-auto mt-2 w-56">
          <QrCode text={link} label={`${formatMoney(amount)} ka UPI QR code`} />
        </div>
        {amount <= GALLERY_QR_LIMIT && (
          <p className="mt-2 text-[15px] text-soft">
            Isi phone par hain to QR ka screenshot lekar UPI app ke scanner mein gallery se kholein.
          </p>
        )}
      </section>

      <section className="mt-8 border-t border-line pt-6">
        <h2 className="text-xl font-semibold">2. Pay karne ke baad batayein</h2>
        <form onSubmit={submit} className="mt-3 space-y-4" noValidate>
          <Field
            label="UTR number"
            hint="12 digit ka number. UPI app ki receipt mein UTR, UPI Ref No. ya UPI transaction ID ke naam se hota hai."
            error={fields.utr}
          >
            {(props) => (
              <input
                {...props}
                inputMode="numeric"
                autoComplete="off"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
              />
            )}
          </Field>
          <FormError message={message} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Bhej rahe hain…' : `Maine ${formatMoney(amount)} pay kar diya`}
          </Button>
          <p className="text-[15px] text-soft">UPI PIN ya OTP yahan kabhi na likhein.</p>
        </form>
      </section>
    </>
  );
}
