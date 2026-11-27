import { type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TableHTMLAttributes } from 'react';
export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    label?: ReactNode;
}
export declare function Checkbox({ label, id, className, ...props }: CheckboxProps): import("react").JSX.Element;
export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
    label?: ReactNode;
}
export declare function Select({ label, id, className, children, ...props }: SelectProps): import("react").JSX.Element;
export interface DialogProps {
    open: boolean;
    onClose: () => void;
    title: string;
    children?: ReactNode;
    className?: string;
}
export declare function Dialog({ open, onClose, title, children, className }: DialogProps): import("react").ReactPortal | null;
export interface TableColumn<T> {
    key: string;
    header: ReactNode;
    render: (row: T, index: number) => ReactNode;
}
export interface TableProps<T> extends Omit<TableHTMLAttributes<HTMLTableElement>, 'children'> {
    columns: readonly TableColumn<T>[];
    rows: readonly T[];
    getRowKey: (row: T, index: number) => string | number;
    emptyContent?: ReactNode;
}
export declare function Table<T>({ columns, rows, getRowKey, emptyContent, className, ...props }: TableProps<T>): import("react").JSX.Element;
