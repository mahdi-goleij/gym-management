"use client";

import React from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Input, type InputProps } from "@/components/ui/Input";
import { stripNonDigits } from "@/lib/utils/digits";

export interface CurrencyInputProps<T extends FieldValues>
  extends Omit<InputProps, "name" | "value" | "onChange" | "onBlur" | "error"> {
  control: Control<T>;
  name: FieldPath<T>;
  unit?: string;
}

export function CurrencyInput<T extends FieldValues>({
  control,
  name,
  unit = "تومان",
  ...props
}: CurrencyInputProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const numeric = Number(field.value) || 0;
        const displayValue = numeric > 0 ? numeric.toLocaleString("en-US") : field.value === 0 ? "0" : "";
        return (
          <Input
            {...props}
            name={field.name}
            ref={field.ref}
            type="text"
            inputMode="numeric"
            dir="ltr"
            className="text-left font-mono"
            value={displayValue}
            onBlur={field.onBlur}
            onChange={(e) => {
              const cleaned = stripNonDigits(e.target.value);
              field.onChange(cleaned ? Number(cleaned) : 0);
            }}
            endIcon={
              <span className="text-[11px] font-bold text-text-subtle pointer-events-none select-none">
                {unit}
              </span>
            }
            error={fieldState.error?.message}
          />
        );
      }}
    />
  );
}
