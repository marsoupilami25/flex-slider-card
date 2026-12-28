import type { FakeHomeAssistant } from "../fakes";

/** The card called these services, in this order, and no other one. */
export function expectCalls(
  ha: FakeHomeAssistant,
  ...calls: [service: string, entity: string, data: Record<string, unknown>][]
): void {
  expect(ha.calls).toEqual(
    calls.map(([service, entity, data]) => ({ service, entity, data }))
  );
}
