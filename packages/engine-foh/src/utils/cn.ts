type ClassValue = string | false | null | undefined | ClassDictionary;
type ClassDictionary = Record<string, boolean | undefined | null>;

/**
 * Object-style classname helper — prefer conditionals next to the markup:
 *   cn('base classes', { 'is-active': isActive, 'opacity-40': isDisabled })
 */
export default function cn(...values: ClassValue[]): string {
  const classes: string[] = [];

  for (const value of values) {
    if (!value) continue;
    if (typeof value === 'string') {
      classes.push(value);
      continue;
    }
    for (const [className, enabled] of Object.entries(value)) {
      if (enabled) classes.push(className);
    }
  }

  return classes.join(' ');
}
