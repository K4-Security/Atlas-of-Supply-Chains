import styles from './Stepper.module.css';

type StepperProps = {
  steps: string[];
  current: number;
  label: string;
  /** Marks the steps before current with a check; current may equal steps.length when all are done. */
  showDone?: boolean;
  /** Read after a done step's name, such as "done". */
  doneLabel?: string;
};

export function Stepper({ steps, current, label, showDone = false, doneLabel }: StepperProps) {
  return (
    <ol className={styles.stepper} aria-label={label}>
      {steps.map((step, index) => {
        const isCurrent = index === current;
        const isDone = showDone && index < current;
        return (
          <li
            key={step}
            className={[styles.step, isCurrent && styles.current, isDone && styles.done].filter(Boolean).join(' ')}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className={styles.item}>
              <span className={styles.number} aria-hidden="true">
                {isDone ? '\u2713' : index + 1}
              </span>
              <span className={styles.label}>
                {step}
                {isDone && doneLabel && <span className="visually-hidden">{` (${doneLabel})`}</span>}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
