import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'N/A';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'N/A';
  return `${Math.round(value)}%`;
}

export function formatDistance(miles: number): string {
  return `${miles.toFixed(1)} miles`;
}

export function getRiskColor(tier: string): { bg: string; text: string; border: string } {
  switch (tier) {
    case 'low':
      return {
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-400',
        border: 'border-emerald-500/20',
      };
    case 'medium':
      return {
        bg: 'bg-yellow-500/10',
        text: 'text-yellow-400',
        border: 'border-yellow-500/20',
      };
    case 'high':
      return {
        bg: 'bg-red-500/10',
        text: 'text-red-400',
        border: 'border-red-500/20',
      };
    default:
      return {
        bg: 'bg-slate-500/10',
        text: 'text-slate-400',
        border: 'border-slate-500/20',
      };
  }
}

export function getMarkupColor(percent: number | null): { text: string; bar: string } {
  if (percent === null) return { text: 'text-slate-400', bar: 'bg-slate-500' };

  if (percent <= 25) return { text: 'text-emerald-400', bar: 'bg-emerald-500' };
  if (percent <= 50) return { text: 'text-green-400', bar: 'bg-green-500' };
  if (percent <= 100) return { text: 'text-yellow-400', bar: 'bg-yellow-500' };
  if (percent <= 200) return { text: 'text-orange-400', bar: 'bg-orange-500' };
  return { text: 'text-red-400', bar: 'bg-red-500' };
}

export function getConfidenceBadge(tier: string): { bg: string; text: string } {
  switch (tier) {
    case 'high':
      return { bg: 'bg-emerald-500/20', text: 'text-emerald-300' };
    case 'medium':
      return { bg: 'bg-yellow-500/20', text: 'text-yellow-300' };
    default:
      return { bg: 'bg-slate-500/20', text: 'text-slate-300' };
  }
}
