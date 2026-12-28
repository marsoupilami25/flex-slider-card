// The world of the card, for its tests: a small Home Assistant, with the
// entities of the manual tests at their initial value
// (manual/config/packages/entities.yaml).

import type { HomeAssistant } from "custom-card-helpers";

export const TEST1 = "input_number.inputnumbertest1";
export const TEST2 = "input_number.inputnumbertest2";
export const TEST3 = "input_number.inputnumbertest3";
export const TEST4 = "input_number.inputnumbertest4";
export const REF = "input_number.inputnumbertestref";
export const NUMBER_MIN = "number.numbertestmin";
export const NUMBER_MAX = "number.numbertestmax";
export const TIME_MIN = "input_datetime.inputheuretestmin";
export const TIME_MAX = "input_datetime.inputheuretestmax";
export const COVER = "cover.volettest";

export interface Call {
  service: string;
  entity: string;
  data: Record<string, unknown>;
}

interface State {
  entity_id: string;
  state: string;
  attributes: Record<string, unknown>;
}

const time = { has_date: false, has_time: true };

const INITIAL: Record<
  string,
  [state: string, attributes?: Record<string, unknown>]
> = {
  [TEST1]: ["19.0"],
  [TEST2]: ["23.0"],
  [TEST3]: ["26.0"],
  [TEST4]: ["29.0"],
  [REF]: ["21.0"],
  [NUMBER_MIN]: ["20.0"],
  [NUMBER_MAX]: ["25.0"],
  [TIME_MIN]: ["08:00:00", time],
  [TIME_MAX]: ["20:00:00", time],
  [COVER]: ["open", { current_position: 60 }],
};

/**
 * A Home Assistant. `calls` records the services that the card calls. As in the
 * real one, a call changes the entity, and the card then gets a new `hass`.
 */
export class FakeHomeAssistant {
  public readonly calls: Call[] = [];
  /** The error of the next service calls, if any. */
  public failure: unknown;
  /** Called with each new `hass`: the harness gives it to the card. */
  public onChange?: (hass: HomeAssistant) => void;

  private _states: Record<string, State> = {};
  private _hass!: HomeAssistant;

  constructor() {
    for (const [id, [state, attributes]] of Object.entries(INITIAL)) {
      this._states[id] = { entity_id: id, state, attributes: attributes ?? {} };
    }
    this._renew();
  }

  public get hass(): HomeAssistant {
    return this._hass;
  }

  public state(id: string): string | undefined {
    return this._states[id]?.state;
  }

  /** Change an entity, or create it. */
  public set(
    id: string,
    state: string | number,
    attributes?: Record<string, unknown>
  ): void {
    this._states = {
      ...this._states,
      [id]: {
        entity_id: id,
        state: String(state),
        attributes: attributes ?? this._states[id]?.attributes ?? {},
      },
    };
    this._renew();
  }

  public remove(id: string): void {
    const { [id]: _removed, ...states } = this._states;
    this._states = states;
    this._renew();
  }

  private _renew(): void {
    this._hass = {
      states: this._states,
      callService: this._callService,
      localize: () => "",
      language: "en",
      locale: {
        language: "en",
        number_format: "language",
        time_format: "language",
      },
      config: { time_zone: "Europe/Paris" },
    } as unknown as HomeAssistant;
    this.onChange?.(this._hass);
  }

  private _callService = async (
    domain: string,
    service: string,
    data: Record<string, unknown> = {},
    target: { entity_id?: string } = {}
  ): Promise<void> => {
    if (this.failure !== undefined) {
      throw this.failure;
    }
    const entity = target.entity_id ?? "";
    this.calls.push({ service: `${domain}.${service}`, entity, data });
    switch (service) {
      case "set_value":
        this.set(entity, Number(data.value).toFixed(1));
        break;
      case "set_datetime":
        this.set(entity, `${data.time}:00`);
        break;
      case "set_cover_position":
        this.set(entity, data.position === 0 ? "closed" : "open", {
          current_position: data.position,
        });
        break;
    }
  };
}
