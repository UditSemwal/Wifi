import { useState } from 'react';
import { SlowNotice } from '../components/Layout.jsx';
import { Button, Field, FormError } from '../components/ui.jsx';
import { useSubmit } from '../components/useSubmit.js';
import { useAuth } from '../context/AuthContext.jsx';

const WIRES = ['orange', 'blue', 'green', 'brown'];

export function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const { submit, busy, fields, message } = useSubmit(() => login(email, password));

  return (
    <div className="min-h-dvh bg-white">
      <SlowNotice />
      {/* The four wire pairs of a LAN cable: the colours used across the app. */}
      <div aria-hidden="true" className="flex h-24">
        {WIRES.map((color) => (
          <span key={color} className="flex flex-1" style={{ '--wire': `var(--color-${color})` }}>
            <span className="flex-1 bg-(--wire)" />
            <span className="wire-striped flex-1" />
          </span>
        ))}
      </div>
      <main className="mx-auto max-w-sm px-5 py-10">
        <h1 className="text-4xl font-bold">NetBill</h1>
        <p className="mt-1 mb-8 text-soft">Log in to manage your WiFi customers and bills.</p>
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email" error={fields.email}>
            {(props) => (
              <input
                {...props}
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            )}
          </Field>
          <Field label="Password" error={fields.password}>
            {(props) => (
              <input
                {...props}
                type={visible ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            )}
          </Field>
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              className="size-5 accent-ink"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
            />
            Show password
          </label>
          <FormError message={message} />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </Button>
        </form>
      </main>
    </div>
  );
}
