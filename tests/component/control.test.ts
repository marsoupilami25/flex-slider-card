// The control test of the component tests: a card that sends a wrong value, on
// purpose. It passes only if the check of the service calls detects it.

import { drag, mountCard } from "./harness";
import { TEST1 } from "../fakes";
import { expectCalls } from "./checks";
import { FlexSliderCardEntity } from "../../src/flex-slider-card-entity";

it("detects a card that sends a wrong value", async () => {
  const send = FlexSliderCardEntity.prototype.setSliderValue;
  vi.spyOn(FlexSliderCardEntity.prototype, "setSliderValue").mockImplementation(
    function (this: FlexSliderCardEntity, value: number) {
      return send.call(this, value + 1);
    }
  );
  const { card, ha } = await mountCard({
    min: 10,
    max: 40,
    entities: [{ entity: TEST1 }],
  });
  await drag(card, 0, 25);

  // The reason counts: the call is there, only its value is wrong
  expectCalls(ha, ["input_number.set_value", TEST1, { value: 26 }]);
  expect(() =>
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 25 }])
  ).toThrow(/deeply equal/);
});
