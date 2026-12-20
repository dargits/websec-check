import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  gradient?: boolean;
  children: ReactNode;
}

export function Card({ gradient = false, className = '', children, ...rest }: CardProps) {
  return (
    <div className={`rounded-2xl ${gradient ? 'gradient-border' : 'surface-card'} ${className}`} {...rest}>
      {children}
    </div>
  );
}
