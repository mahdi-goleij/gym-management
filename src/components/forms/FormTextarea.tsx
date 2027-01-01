"use client";

import React from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Textarea, type TextareaProps } from "@/components/ui/Textarea";

export interface FormTextareaProps<T extends FieldValues>
  extends Omit<TextareaProps, "name" | "value" | "onChange" | "onBlur" | "error"> {
  control: Control<T>;
  name: FieldPath<T>;
}

export function FormTextarea<T extends FieldValues>({
  control,
  name,
  ...props
}: FormTextareaProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Textarea
          {...props}
          name={field.name}
          ref={field.ref}
          value={field.value ?? ""}
          onBlur={field.onBlur}
          onChange={field.onChange}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
