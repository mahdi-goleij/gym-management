"use client";

import React from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Input, type InputProps } from "@/components/ui/Input";
import { stripNonDigits } from "@/lib/utils/digits";

export interface FormInputProps<T extends FieldValues>
  extends Omit<InputProps, "name" | "value" | "onChange" | "onBlur" | "error"> {
  control: Control<T>;
  name: FieldPath<T>;
  digitsOnly?: boolean;
  maxDigits?: number;
}

export function FormInput<T extends FieldValues>({
  control,
  name,
  digitsOnly = false,
  maxDigits,
  ...props
}: FormInputProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Input
          {...props}
          name={field.name}
          ref={field.ref}
          value={field.value ?? ""}
          onBlur={field.onBlur}
          onChange={(e) => {
            let val = e.target.value;
            if (digitsOnly) {
              val = stripNonDigits(val);
              if (maxDigits) val = val.slice(0, maxDigits);
            }
            field.onChange(val);
          }}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
