module.exports = ({ widths }) => {
  const mediaQueries = new Map(
    Object.entries(widths).map(([name, width]) => [`(--${name}-up)`, `(min-width: ${width}px)`]),
  );

  return {
    postcssPlugin: 'project-breakpoints',
    AtRule: {
      media(rule) {
        const query = mediaQueries.get(rule.params);
        if (query) {
          rule.params = query;
        } else if (rule.params.startsWith('(--')) {
          throw rule.error(`Unknown breakpoint alias: ${rule.params}`);
        }
      },
    },
  };
};

module.exports.postcss = true;
