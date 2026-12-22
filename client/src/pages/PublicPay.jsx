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
        {!bill && !state.error && <p className="text-soft">Opening your bill…</p>}
        {!bill && state.error && (
          <>
            <p role="alert">{state.error.message}</p>
            <Button variant="outline" className="mt-4" onClick={state.reload}>
              Try again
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
      <h1 className="text-[28px] leading-tight font-semibold break-words">Hello {bill.name}</h1>
      <p className="mt-2 text-soft">
        {bill.plan?.name}, {bill.plan?.speed_mbps} Mbps, {formatMoney(bill.monthly_price)} per month
      </p>

      {claim?.status === 'pending' ? (
        <Waiting bill={bill} claim={claim} />
      ) : (
        <>
          <DueLine bill={bill} />
          {claim?.status === 'rejected' && (
            <p className="mt-4 border-l-4 border-orange bg-[#fff3ec] px-3 py-2">
              Your last payment (UTR {claim.utr}) could not be confirmed. If money left your account, call us and do not pay
              again.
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
    return <p className="mt-4 font-medium text-green">Nothing is due now. Your next due date is {date}.</p>;
  }
  return (
    <p className={`mt-4 font-medium ${bill.days_until_due < 0 ? 'text-orange' : 'text-blue'}`}>
      {formatMoney(bill.amount_due)} due{bill.months_due > 1 && ` for ${bill.months_due} months`}. Due date: {date}
    </p>
  );
}

function Waiting({ bill, claim }) {
  return (
    <div role="status" className="mt-6">
      <h2 className="text-xl font-semibold text-green">We have your payment details</h2>
      <p className="mt-2">
        {formatMoney(claim.amount)}, UTR {claim.utr}. We will check our bank and confirm it. Do not pay again.
      </p>
      {bill.owner_whatsapp && (
        <>
          <p className="mt-4">For faster confirmation, tell us on WhatsApp too:</p>
          <a
            href={paidLink({ ownerPhone: bill.owner_whatsapp, name: bill.name, amount: claim.amount, utr: claim.utr })}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass('whatsapp')} mt-3 w-full`}
          >
            Tell us on WhatsApp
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
    return <p className="mt-6">Your connection is inactive. Call us to restart it.</p>;
  }
  if (!bill.upi_id) {
    return <p className="mt-6">Online payment is not available yet. Please contact us.</p>;
  }

  const link = upiLink({ upiId: bill.upi_id, upiName: bill.upi_name, amount });

  return (
    <>
      <section className="mt-6">
        <h2 className="text-xl font-semibold">1. Pay by UPI</h2>
        <div className="mt-3">
          <Field label="How many months?">
            {(props) => (
              <select {...props} value={months} onChange={(e) => setMonths(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {i === 0 ? '1 month' : `${i + 1} months`}, {formatMoney(bill.monthly_price * (i + 1))}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        {bill.pay_button && (
          <a href={link} className={`${buttonClass('primary')} mt-4 w-full`}>
            Pay {formatMoney(amount)} with a UPI app
          </a>
        )}

        <div className="mt-4 rounded-md bg-ground px-4 py-4">
          <p className="text-soft">Send {formatMoney(amount)} to this UPI ID:</p>
          <p className="mt-1 text-xl font-semibold break-all">{bill.upi_id}</p>
          {bill.upi_name && <p className="text-[15px] text-soft">Name: {bill.upi_name}</p>}
          <div className="mt-3 grid">
            <CopyButton
              text={bill.upi_id}
              variant={bill.pay_button ? 'outline' : 'primary'}
              label="Copy UPI ID"
              done="Copied. Now open your UPI app"
            />
          </div>
          <p className="mt-3 text-[15px] text-soft">
            In your UPI app choose &quot;Pay to UPI ID&quot;, paste this ID and send {formatMoney(amount)}.
          </p>
        </div>

        <p className="mt-6 font-medium">Or scan this QR code from another phone:</p>
        <div className="mx-auto mt-2 w-56">
          <QrCode text={link} label={`UPI QR code for ${formatMoney(amount)}`} />
        </div>
        {amount <= GALLERY_QR_LIMIT && (
          <p className="mt-2 text-[15px] text-soft">
            On this phone, take a screenshot of the QR code and open it from the gallery in your UPI app&apos;s scanner.
          </p>
        )}
      </section>

      <section className="mt-8 border-t border-line pt-6">
        <h2 className="text-xl font-semibold">2. Tell us after you pay</h2>
        <form onSubmit={submit} className="mt-3 space-y-4" noValidate>
          <Field
            label="UTR number"
            hint="A 12-digit number on your UPI receipt. It may be called UTR, UPI Ref No. or UPI transaction ID."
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
            {busy ? 'Sending…' : `I have paid ${formatMoney(amount)}`}
          </Button>
          <p className="text-[15px] text-soft">Never enter your UPI PIN or OTP here.</p>
        </form>
      </section>
    </>
  );
}
