"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { useRef, useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { inquirySchema, travelStyles, type InquiryInput } from "@/lib/inquiry-schema";
import { inquiryCopy, inquiryFieldHelp } from "@/lib/inquiry-copy";
import type { GuideLanguage } from "@/lib/guide-languages";

type Context = Partial<Pick<InquiryInput, "preferredPlace" | "arrival" | "departure" | "adults" | "style" | "destination" | "tour" | "experience">>;

export function InquiryForm({ context, today, language }: { context: Context; today: string; language: GuideLanguage }) {
  const copy = inquiryCopy[language];
  const labels = copy.fields;
  const submission = useRef<{ body: string; key: string } | null>(null);
  const [reference, setReference] = useState("");
  const [feedback, setFeedback] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<InquiryInput>({
    resolver: zodResolver(inquirySchema),
    defaultValues: {
      name: "", email: "", phone: "", country: "", preferredPlace: "Flexible", arrival: "", departure: "",
      adults: 2, children: 0, style: "Tailor-made", budget: "", message: "",
      destination: "", tour: "", experience: "", website: "", ...context,
    },
  });

  async function submit(data: InquiryInput) {
    setFeedback("");
    try {
      const body = JSON.stringify(language === "en" ? data : { ...data, language });
      if (submission.current?.body !== body) submission.current = { body, key: crypto.randomUUID() };
      const response = await fetch("/api/inquiries", {
        method: "POST", body,
        headers: { "content-type": "application/json", "idempotency-key": submission.current.key },
      });
      const result = await response.json();
      if (response.ok) {
        setReference(result.reference);
        return;
      }
      for (const [field, messages] of Object.entries(result.fields ?? {})) {
        if (Object.hasOwn(labels, field) && Array.isArray(messages)) {
          setError(field as FieldPath<InquiryInput>, { message: messages[0] });
        }
      }
      const validationError = Object.keys(result.fields ?? {}).length > 0;
      const message = response.status === 429 ? copy.rateLimit
        : response.status === 422 ? (validationError ? copy.invalid : `${copy.unavailable} ${copy.custom}`)
          : copy.failure;
      setFeedback(language === "en" ? result.message ?? message : message);
    } catch {
      setFeedback(copy.network);
    }
  }

  if (reference) return (
    <div role="status" className="rounded border border-[#C5A46D] bg-white p-6">
      <h2 className="text-xl font-semibold">{copy.received}</h2>
      <p>{copy.reference} <strong>{reference}</strong>. {copy.followUp}</p>
    </div>
  );

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(submit, () => setFeedback(copy.invalid))(event)} className="grid gap-5 sm:grid-cols-2">
      {Object.entries(labels).map(([key, label]) => {
        const field = key as keyof typeof labels;
        const error = errors[field]?.message && (language === "en" ? errors[field]?.message : inquiryFieldHelp[language][field]);
        const type = field === "arrival" || field === "departure" ? "date" : field === "adults" || field === "children" ? "number" : field === "email" ? "email" : field === "phone" ? "tel" : "text";
        const attributes = {
          ...register(field, { valueAsNumber: type === "number" }),
          id: field,
          "aria-invalid": Boolean(error),
          "aria-describedby": error ? `${field}-error` : undefined,
          className: "w-full rounded border border-[#777D78] bg-white p-3 text-[#252A27]",
        };
        return (
          <div key={field} className={field === "message" ? "sm:col-span-2" : ""}>
            <label htmlFor={field} className="mb-1 block font-medium">{label}</label>
            {field === "style" ? <select {...attributes}>{travelStyles.map((style) => <option key={style} value={style}>{copy.styles[style] ?? style}</option>)}</select>
              : field === "message" ? <textarea {...attributes} rows={4} maxLength={3000} />
                : <input {...attributes} type={type} min={type === "date" ? today : field === "adults" ? 1 : field === "children" ? 0 : undefined} max={type === "number" ? 50 : undefined} />}
            {error && <p id={`${field}-error`} className="mt-1 text-sm text-red-800">{error}</p>}
          </div>
        );
      })}
      <div className="hidden" aria-hidden="true">
        <label>Website <input autoComplete="off" tabIndex={-1} {...register("website")} /></label>
      </div>
      {(["destination", "tour", "experience"] as const).map((field) => <input type="hidden" key={field} {...register(field)} />)}
      {feedback && <p role="alert" className="text-red-800 sm:col-span-2">{feedback}</p>}
      <Button type="submit" disabled={isSubmitting} className="w-fit rounded bg-[#173D32] px-6 py-3 font-semibold text-white disabled:opacity-65">
        {isSubmitting ? copy.sending : copy.submit}
      </Button>
    </form>
  );
}
