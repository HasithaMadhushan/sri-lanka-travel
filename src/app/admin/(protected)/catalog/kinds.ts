export const kinds = ["destinations", "tours", "experiences"] as const;
export type Kind = typeof kinds[number];

export function isKind(value: string): value is Kind {
  return kinds.some((kind) => kind === value);
}

export const names: Record<Kind, string> = {
  destinations: "Destination",
  tours: "Tour",
  experiences: "Experience",
};
