"use client";

import React from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Select, type SelectProps } from "@/components/ui/Select";

export interface FormSelectProps<T extends FieldValues>
  extends Omit<SelectProps, "name" | "value" | "onChange" | "onBlur" | "error"> {
  control: Control<T>;
  name: FieldPath<T>;
  onValueChange?: (value: string) => void;
}

export function FormSelect<T extends FieldValues>({
  control,
  name,
  onValueChange,
  ...props
}: FormSelectProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Select
          {...props}
          name={field.name}
          ref={field.ref}
          value={field.value ?? ""}
          onBlur={field.onBlur}
          onChange={(e) => {
            field.onChange(e.target.value);
            onValueChange?.(e.target.value);
          }}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
