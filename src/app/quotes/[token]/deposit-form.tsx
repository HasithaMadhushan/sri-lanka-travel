"use client";

import { useActionState, useEffect, useRef } from "react";
import { startDeposit, type DepositState } from "./deposit-actions";
import type { GuideLanguage } from "@/lib/guide-languages";
import { quoteCopy } from "@/lib/quote-copy";

const fields = [
  { name: "first_name", autocomplete: "given-name", max: 80 },
  { name: "last_name", autocomplete: "family-name", max: 80 },
  { name: "email", autocomplete: "email", type: "email", max: 254 },
  { name: "phone", autocomplete: "tel", type: "tel", max: 30 },
  { name: "address", autocomplete: "street-address", max: 180 },
  { name: "city", autocomplete: "address-level2", max: 100 },
  { name: "country", autocomplete: "country-name", max: 100 },
] satisfies { name: keyof typeof quoteCopy.en.fields; autocomplete: string; type?: string; max: number }[];

const initial: DepositState = {};

export function DepositForm({ token, sandbox, language }: { token: string; sandbox: boolean; language: GuideLanguage }) {
  const copy = quoteCopy[language];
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
    <button className="button-solid">{copy.continuePayment}</button>
  </form>;

  return <form action={action} className="space-y-4">
    <h2 className="text-2xl">{copy.pay}</h2>
    {sandbox && <p>{copy.sandbox}</p>}
    <p>{copy.paymentHelp}</p>
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map(({ name, autocomplete, type, max }) => (
        <label key={name} className={name === "address" ? "sm:col-span-2" : undefined}>
          <span className="block text-sm font-medium">{copy.fields[name]}</span>
          <input className="mt-1 w-full rounded border border-[var(--muted)] bg-white p-3" name={name} type={type ?? "text"}
            autoComplete={autocomplete} maxLength={max} required />
        </label>
      ))}
    </div>
    {state.error && <p role="alert">{copy.errors[state.error]}</p>}
    <button className="button-solid" disabled={pending}>{pending ? copy.preparing : copy.continuePayment}</button>
  </form>;
}
