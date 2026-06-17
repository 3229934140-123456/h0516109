import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { SceneType } from '../../shared/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function daysBetween(from: Date | string, to: Date | string): number {
  const f = typeof from === 'string' ? new Date(from) : from;
  const t = typeof to === 'string' ? new Date(to) : to;
  return Math.ceil((t.getTime() - f.getTime()) / (1000 * 60 * 60 * 24));
}

export function daysUntil(deadline: string): { days: number; label: string; urgent: boolean } {
  const days = daysBetween(new Date(), deadline);
  if (days < 0) return { days, label: '已截止', urgent: true };
  if (days === 0) return { days, label: '今日截止', urgent: true };
  if (days === 1) return { days, label: '明天截止', urgent: true };
  if (days <= 3) return { days, label: `${days} 天后截止`, urgent: true };
  if (days <= 7) return { days, label: `${days} 天后截止`, urgent: false };
  return { days, label: `${days} 天后截止`, urgent: false };
}

export function formatDate(date: string | Date, opts: Intl.DateTimeFormatOptions = {}): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const defaults: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };
  return d.toLocaleDateString('zh-CN', { ...defaults, ...opts });
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return `${formatDate(d)} ${d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}`;
}

export function relativeTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const diff = Date.now() - d.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '刚刚';
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} 天前`;
  return formatDate(d);
}

export function calcMatchScore(userSkills: string[], required: string[]): number {
  if (!required.length) return 50;
  const matched = userSkills.filter((s) => required.includes(s)).length;
  return Math.round((matched / required.length) * 100);
}

export function sceneColor(scene: SceneType): { bg: string; text: string; border: string } {
  const map: Record<SceneType, { bg: string; text: string; border: string }> = {
    gaming: { bg: 'bg-violet-500/10', text: 'text-violet-300', border: 'border-violet-500/30' },
    sports: { bg: 'bg-emerald-500/10', text: 'text-emerald-300', border: 'border-emerald-500/30' },
    startup: { bg: 'bg-amber-500/10', text: 'text-amber-300', border: 'border-amber-500/30' },
    competition: { bg: 'bg-sky-500/10', text: 'text-sky-300', border: 'border-sky-500/30' },
    other: { bg: 'bg-slate-500/10', text: 'text-slate-300', border: 'border-slate-500/30' },
  };
  return map[scene];
}

export const CITIES = ['北京', '上海', '广州', '深圳', '杭州', '成都', '武汉', '南京', '西安', '重庆', '远程/线上'];

export function addDays(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export function getMonday(d = new Date()): Date {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(date.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}
