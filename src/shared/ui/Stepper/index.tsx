import styles from './Stepper.module.css';

type StepperProps = {
  steps: string[];
  current: number;
  label: string;
};

export function Stepper({ steps, current, label }: StepperProps) {
  return (
    <ol className={styles.stepper} aria-label={label}>
      {steps.map((step, index) => {
        const isCurrent = index === current;
        return (
          <li
            key={step}
            className={isCurrent ? `${styles.step} ${styles.current}` : styles.step}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className={styles.item}>
              <span className={styles.number} aria-hidden="true">
                {index + 1}
              </span>
              <span className={styles.label}>{step}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
