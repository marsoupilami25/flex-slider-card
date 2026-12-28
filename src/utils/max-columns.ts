/**
 * The number of columns of the view. Home Assistant gives it to its cards with the
 * context protocol of the Web Components, under this name. Only a sections view
 * gives one.
 */
const MAX_COLUMNS_CONTEXT = "lovelace-max-columns";

type Unsubscribe = () => void;

/** Call `onChange` with the number of columns, now and at each change. */
export function subscribeMaxColumns(
  element: HTMLElement,
  onChange: (maxColumns: number | undefined) => void
): Unsubscribe {
  let unsubscribe: Unsubscribe | undefined;
  element.dispatchEvent(
    Object.assign(
      new Event("context-request", { bubbles: true, composed: true }),
      {
        context: MAX_COLUMNS_CONTEXT,
        contextTarget: element,
        callback: (value: number | undefined, stop?: Unsubscribe): void => {
          unsubscribe = stop;
          onChange(value);
        },
        subscribe: true,
      }
    )
  );
  return () => unsubscribe?.();
}
