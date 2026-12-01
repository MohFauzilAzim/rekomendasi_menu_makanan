'use client';

import type { ReactNode } from 'react';

interface ConfirmFormProps {
  action: (formData: FormData) => void | Promise<void>;
  confirmMessage: string;
  className?: string;
  children: ReactNode;
}

export function ConfirmForm({
  action,
  confirmMessage,
  className,
  children,
}: ConfirmFormProps) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(e) => {
        if (!window.confirm(confirmMessage)) {
          e.preventDefault();
        }
      }}
    >
      {children}
    </form>
  );
}
