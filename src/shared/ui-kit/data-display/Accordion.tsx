import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../utils/cn';
import styles from './Accordion.module.css';

export interface AccordionProps {
  title: ReactNode;
  /** Short text under the title, e.g. "2 of 5 watched". */
  meta?: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  className?: string;
}

/** One section that opens and closes; the caller keeps the open state. */
export function Accordion({ title, meta, open, onToggle, children, className }: AccordionProps) {
  const id = useId();
  const headerId = `${id}-header`;
  const panelId = `${id}-panel`;

  return (
    <div className={cn(styles.accordion, className)}>
      <button
        type="button"
        id={headerId}
        className={styles.header}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className={styles.headerText}>
          <span className={styles.title}>{title}</span>
          {meta ? <span className={styles.meta}>{meta}</span> : null}
        </span>
        <span className={cn(styles.chevron, open && styles.chevronOpen)} aria-hidden />
      </button>
      {open ? (
        <div id={panelId} role="region" aria-labelledby={headerId} className={styles.panel}>
          {children}
        </div>
      ) : null}
    </div>
  );
}

export interface ListButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Marks the row that is currently shown. */
  selected?: boolean;
  /** Icon before the text. */
  leading?: ReactNode;
  /** Small text or icon at the far end. */
  trailing?: ReactNode;
}

/** A full-width row that can be pressed, for lists; long text wraps instead of being cut. */
export function ListButton({
  selected = false,
  leading,
  trailing,
  className,
  children,
  type = 'button',
  ...rest
}: ListButtonProps) {
  return (
    <button
      type={type}
      className={cn(styles.listButton, selected && styles.listButtonSelected, className)}
      aria-current={selected ? 'true' : undefined}
      {...rest}
    >
      {leading ? <span className={styles.listButtonSlot}>{leading}</span> : null}
      <span className={styles.listButtonBody}>{children}</span>
      {trailing ? <span className={styles.listButtonSlot}>{trailing}</span> : null}
    </button>
  );
}
