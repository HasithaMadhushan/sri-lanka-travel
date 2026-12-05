"use client";

import { useActionState, useEffect, useRef } from "react";
import { startDeposit, type DepositState } from "./deposit-actions";

const fields = [
  { name: "first_name", label: "First name", autocomplete: "given-name", max: 80 },
  { name: "last_name", label: "Last name", autocomplete: "family-name", max: 80 },
  { name: "email", label: "Email", autocomplete: "email", type: "email", max: 254 },
  { name: "phone", label: "Phone with country code", autocomplete: "tel", type: "tel", max: 30 },
  { name: "address", label: "Billing address", autocomplete: "street-address", max: 180 },
  { name: "city", label: "City", autocomplete: "address-level2", max: 100 },
  { name: "country", label: "Country", autocomplete: "country-name", max: 100 },
];

const initial: DepositState = {};

export function DepositForm({ token, sandbox }: { token: string; sandbox: boolean }) {
  const [state, action, pending] = useActionState(startDeposit.bind(null, token), initial);
  const checkoutForm = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  useEffect(() => {
    if (state.checkout && checkoutForm.current && !submitted.current) {
      submitted.current = true;
      checkoutForm.current.requestSubmit();
    }
  }, [state.checkout]);

  if (state.checkout) return <form action={state.checkout.endpoint} method="post" ref={checkoutForm}>
    {Object.entries(state.checkout.fields).map(([name, value]) => <input type="hidden" key={name} name={name} value={value} />)}
    <button className="button-solid">Continue to PayHere</button>
  </form>;

  return <form action={action} className="space-y-4">
    <h2 className="text-2xl">Pay your deposit</h2>
    {sandbox && <p>Test checkout. Use sandbox billing details only.</p>}
    <p>PayHere collects your card details on its secure checkout page.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ name, label, autocomplete, type, max }) => (
        <label key={name} className={name === "address" ? "sm:col-span-2" : undefined}>
          <span className="block text-sm font-medium">{label}</span>
          <input className="mt-1 w-full rounded border border-[var(--muted)] bg-white p-3" name={name} type={type ?? "text"}
            autoComplete={autocomplete} maxLength={max} required />
        </label>
      ))}
    </div>
    {state.error && <p role="alert">{state.error}</p>}
    <button className="button-solid" disabled={pending}>{pending ? "Preparing checkout…" : "Continue to PayHere"}</button>
  </form>;
}
