// Small building blocks shared by every page.
import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const BUTTON_STYLES = {
  primary: 'bg-ink text-white hover:bg-[#22396b]',
  outline: 'border border-[#8793aa] bg-white text-ink hover:bg-ground',
  whatsapp: 'bg-green text-white hover:bg-[#095f37]',
  danger: 'border border-orange bg-white text-orange hover:bg-[#fff3ec]',
};

export const buttonClass = (variant = 'primary') =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-4 py-2 font-semibold disabled:opacity-60 ${BUTTON_STYLES[variant]}`;

export function Button({ variant, className = '', type = 'button', ...props }) {
  return <button type={type} className={`${buttonClass(variant)} ${className}`} {...props} />;
}

// Label + control + hint or error. "children" receives the props for the control.
export function Field({ label, hint, error, children }) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {children({
        id,
        className: 'control',
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || hint ? noteId : undefined,
      })}
      {(error || hint) && (
        <p id={noteId} className={`mt-1 text-[15px] ${error ? 'text-orange' : 'text-soft'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

// A form in a sheet. Uses the browser's <dialog>, so focus and Esc work properly.
export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet rounded-t-xl bg-white sm:rounded-xl"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white py-2 pr-2 pl-5">
        <h2 id={titleId} className="text-xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-12 place-items-center rounded-md hover:bg-ground"
        >
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
    </dialog>
  );
}

// Asks before an action that cannot be reversed.
export function ConfirmSheet({ title, text, action, busy, error, onConfirm, onClose }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p>{text}</p>
      <FormError message={error} />
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {busy ? 'Please wait…' : action}
        </Button>
      </div>
    </Sheet>
  );
}

export function FormError({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-4 border-l-4 border-orange bg-[#fff3ec] px-3 py-2">
      {message}
    </p>
  );
}

export function PageHeader({ title, children }) {
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-[28px] leading-tight font-semibold">{title}</h1>
      <div className="flex gap-2">{children}</div>
    </header>
  );
}

// Decides what a list shows: loading, error, empty message or the content.
export function LoadState({ state, isEmpty, empty, children }) {
  if (state.error && !state.data) {
    return (
      <div className="rounded-lg bg-white p-6">
        <p role="alert">{state.error.message}</p>
        <Button variant="outline" className="mt-4" onClick={state.reload}>
          Try again
        </Button>
      </div>
    );
  }
  if (!state.data) return <p className="p-6 text-soft">Loading…</p>;
  if (isEmpty) return <div className="rounded-lg bg-white p-6">{empty}</div>;
  return (
    <>
      {state.error && <FormError message={`${state.error.message} Showing older data.`} />}
      {children}
    </>
  );
}

export function Pager({ data, onPage }) {
  const pages = Math.ceil(data.total / data.page_size);
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between">
      <Button variant="outline" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>
        Previous
      </Button>
      <span>
        Page {data.page} of {pages}
      </span>
      <Button variant="outline" disabled={data.page >= pages} onClick={() => onPage(data.page + 1)}>
        Next
      </Button>
    </nav>
  );
}

// Filter buttons, such as All / Active / Inactive.
export function Filters({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`min-h-11 rounded-full border px-4 font-medium ${
            value === key ? 'border-ink bg-ink text-white' : 'border-[#8793aa] bg-white'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
