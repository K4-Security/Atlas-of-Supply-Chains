export function Flag({ code }: { code: string | null | undefined }) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return null;
  return <span className={`fi fi-${code.toLowerCase()}`} aria-hidden="true" />;
}
