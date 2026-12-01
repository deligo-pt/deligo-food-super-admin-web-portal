"use client";

import { Input } from "@/components/ui/input";
import { parsePrice } from "@/utils/price";
import { useState, type ComponentProps } from "react";

type TProps = Omit<ComponentProps<typeof Input>, "type" | "value" | "onChange" | "inputMode"> & {
  /** NaN: empty, or not a price. */
  value: number | undefined;
  onValueChange: (value: number) => void;
  /** What an empty field means; NaN unless it is optional. */
  emptyValue?: number;
};

/**
 * A price typed freely, with a dot or a comma and no arrows. The text stays as
 * typed; the form gets the number, or NaN, which its validation refuses.
 */
export default function PriceInput({ value = NaN, onValueChange, emptyValue = NaN, ...props }: TProps) {
  const show = (n: number) => (Number.isNaN(n) || n === emptyValue ? "" : String(n));
  const [text, setText] = useState(() => show(value));
  const [known, setKnown] = useState(value);

  // Changed from outside (a reset, or a maximum): show that instead.
  if (!Object.is(known, value)) {
    setKnown(value);
    setText(show(value));
  }

  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={text}
      onChange={(e) => {
        const typed = e.target.value;
        const next = typed.trim() ? parsePrice(typed) : emptyValue;
        setText(typed);
        setKnown(next);
        onValueChange(next);
      }}
    />
  );
}
