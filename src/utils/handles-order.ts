/** The value of a handle, or undefined when it is not known. */
type HandleValue = number | undefined;

/** Whether a value of `left` is above a value of `right`. */
function isAbove(left: HandleValue[], right: HandleValue[]): boolean {
  return left.some((low) =>
    right.some((high) => low !== undefined && high !== undefined && low > high)
  );
}

/** Whether the handle `index` is on the wrong side of another one. */
export function isOutOfOrder(values: HandleValue[], index: number): boolean {
  const value = [values[index]];
  return (
    isAbove(values.slice(0, index), value) ||
    isAbove(value, values.slice(index + 1))
  );
}

/** Whether handles have crossed between `index - 1` and `index`. */
export function isCrossedBefore(values: HandleValue[], index: number): boolean {
  return isAbove(values.slice(0, index), values.slice(index));
}

/** The lowest and highest values that keep the handle `index` in order with the others. */
export function getBounds(
  values: HandleValue[],
  index: number
): [left: number, right: number] {
  const known = (part: HandleValue[]): number[] =>
    part.filter(
      (value): value is number => value !== undefined && !Number.isNaN(value)
    );
  return [
    Math.max(...known(values.slice(0, index))),
    Math.min(...known(values.slice(index + 1))),
  ];
}
