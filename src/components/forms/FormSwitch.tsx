"use client";

import React from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Switch, type SwitchProps } from "@/components/ui/Switch";

export interface FormSwitchProps<T extends FieldValues>
  extends Omit<SwitchProps, "checked" | "onChange"> {
  control: Control<T>;
  name: FieldPath<T>;
}

export function FormSwitch<T extends FieldValues>({
  control,
  name,
  ...props
}: FormSwitchProps<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Switch
          {...props}
          checked={Boolean(field.value)}
          onChange={field.onChange}
        />
      )}
    />
  );
}
