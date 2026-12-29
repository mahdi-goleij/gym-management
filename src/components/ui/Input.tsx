import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, leftIcon, className = '', ...props }, ref) => {
    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label className="text-sm font-semibold text-slate-700 text-right">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="absolute right-3.5 text-slate-400 pointer-events-none">
              {leftIcon}
            </div>
          )}
          <input
            ref={ref}
            className={`w-full bg-white text-slate-900 placeholder:text-slate-400 text-sm rounded-xl border border-slate-200 px-4 py-2.5 transition-all duration-200 outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 disabled:bg-slate-50 disabled:text-slate-500 ${
              leftIcon ? 'pr-11' : ''
            } ${error ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/10' : ''} ${className}`}
            {...props}
          />
        </div>
        {error && (
          <span className="text-xs text-rose-500 text-right font-medium">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';