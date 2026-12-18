// A window event, so the sidebar in layout/ can open the help drawer that lives in component/.
const HELP_OPEN = 'asc:help-open';

export const openHelp = () => window.dispatchEvent(new Event(HELP_OPEN));

export const onHelpOpen = (listener: () => void) => {
  window.addEventListener(HELP_OPEN, listener);
  return () => window.removeEventListener(HELP_OPEN, listener);
};
