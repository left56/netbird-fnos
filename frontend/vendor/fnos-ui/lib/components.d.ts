import { type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'small' | 'medium' | 'large';
}
export declare function Button({ variant, size, className, type, ...props }: ButtonProps): import("react").JSX.Element;
export interface CardProps extends HTMLAttributes<HTMLDivElement> {
    title?: string;
    description?: string;
    extra?: ReactNode;
}
export declare function Card({ title, description, extra, children, className, ...props }: CardProps): import("react").JSX.Element;
export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    hint?: string;
    error?: string;
}
export declare function Input({ label, hint, error, id, className, ...props }: InputProps): import("react").JSX.Element;
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
    tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
    dot?: boolean;
}
export declare function Badge({ tone, dot, className, children, ...props }: BadgeProps): import("react").JSX.Element;
export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
    label?: string;
}
export declare function Switch({ label, className, ...props }: SwitchProps): import("react").JSX.Element;
export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
    value: number;
    max?: number;
    showValue?: boolean;
}
export declare function Progress({ value, max, showValue, className, ...props }: ProgressProps): import("react").JSX.Element;
export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
    src?: string;
    alt?: string;
    size?: 'small' | 'medium' | 'large';
}
export declare function Avatar({ src, alt, size, children, className, ...props }: AvatarProps): import("react").JSX.Element;
export interface TabItem {
    key: string;
    label: ReactNode;
    content: ReactNode;
    disabled?: boolean;
}
export interface TabsProps {
    items: TabItem[];
    defaultValue?: string;
    value?: string;
    onChange?: (value: string) => void;
    className?: string;
}
export declare function Tabs({ items, defaultValue, value, onChange, className }: TabsProps): import("react").JSX.Element;
