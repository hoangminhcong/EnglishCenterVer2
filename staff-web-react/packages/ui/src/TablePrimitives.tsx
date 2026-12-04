import type { HTMLAttributes, ReactNode, TableHTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react'

export function DataTableContainer({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`staff-table-frame ${className}`}>
      {children}
    </div>
  )
}

export function DataTable({ children, className = '', ...rest }: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <table className={`staff-table ${className}`} {...rest}>
      {children}
    </table>
  )
}

export function DataTableHead({ children, className = '', ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={className} {...rest}>
      {children}
    </thead>
  )
}

export function DataTableHeaderCell({ children, className = '', ...rest }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th scope="col" className={className} {...rest}>
      {children}
    </th>
  )
}

export function DataTableRow({ children, className = '', ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={className} {...rest}>
      {children}
    </tr>
  )
}

export function DataTableCell({ children, className = '', ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={className} {...rest}>
      {children}
    </td>
  )
}
