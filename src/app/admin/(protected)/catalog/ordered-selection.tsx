"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, X } from "lucide-react";

type Option = { id: string; label: string };

export function OrderedSelection({ name, label, options, initial }: {
  name: string; label: string; options: Option[]; initial: string[];
}) {
  const fieldId = useId();
  const [selected, setSelected] = useState(initial);
  const [candidate, setCandidate] = useState("");
  const titles = Object.fromEntries(options.map(({ id, label }) => [id, label]));

  function move(index: number, step: number) {
    setSelected((current) => {
      const next = [...current];
      [next[index], next[index + step]] = [next[index + step], next[index]];
      return next;
    });
  }

  return <fieldset className="admin-ordered">
    <legend>{label}</legend>
    <div>
      <label htmlFor={fieldId}>Choose an item</label>
      <select id={fieldId} value={candidate} onChange={(event) => setCandidate(event.target.value)}>
        <option value="">Select an item</option>
        {options.filter(({ id }) => !selected.includes(id)).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
      <button type="button" className="text-link" disabled={!candidate} onClick={() => {
        setSelected((current) => [...current, candidate]);
        setCandidate("");
      }}>Add</button>
    </div>
    <ol aria-label={`Selected ${label.toLowerCase()}`}>
      {selected.map((id, index) => <li key={id}>
        <input type="hidden" name={name} value={id} />
        <span>{titles[id] || "Unavailable item"}</span>
        <button type="button" disabled={index === 0} aria-label={`Move ${titles[id]} up`} onClick={() => move(index, -1)}><ArrowUp size={18} aria-hidden /></button>
        <button type="button" disabled={index === selected.length - 1} aria-label={`Move ${titles[id]} down`} onClick={() => move(index, 1)}><ArrowDown size={18} aria-hidden /></button>
        <button type="button" aria-label={`Remove ${titles[id]}`} onClick={() => setSelected((current) => current.filter((item) => item !== id))}><X size={18} aria-hidden /></button>
      </li>)}
    </ol>
  </fieldset>;
}
