import { clsx, type ClassValue } from "clsx";

/** Class-name helper (shadcn convention) used by UI components. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
