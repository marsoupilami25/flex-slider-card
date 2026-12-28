import { debuglog } from "./utils/utils";
import type { FlexSliderCardConfigMngr } from "./config/flex-slider-card-config-mngr";
import { css, html, LitElement, nothing } from "lit";
import { customElement, property } from "lit/decorators.js";

export enum FlexSliderCardValuesBarMode {
  DEFAULT = "default",
  USERUPDATE = "userupdate",
}

export type FlexSliderCardValuesBarSetModeCallback = (
  mode: FlexSliderCardValuesBarMode,
  handle?: number
) => void;
/**
 * `values`: during a move, undefined for the handles that did not move.
 * `isPlaced`: whether the handle that the user moves is at a place where it may stay.
 */
export type FlexSliderCardValuesBarSetValueCallback = (
  values: (number | undefined)[],
  isPlaced?: boolean
) => void;

@customElement("flex-slider-card-valuesbar")
export class FlexSliderCardValuesBar extends LitElement {
  /****************************************************/
  /* private parameters                               */
  /****************************************************/

  @property({ attribute: false })
  public config?: FlexSliderCardConfigMngr;
  @property({ attribute: false })
  public values: number[] = [0, 100];
  @property({ type: Boolean, reflect: true })
  public inactive = false;

  private _mode: FlexSliderCardValuesBarMode =
    FlexSliderCardValuesBarMode.DEFAULT; // mode of the values bar, either "default" or "userupdate"
  private _handle: number | null = null; // index of the handle currently being updated by the user, null if no handle is being updated
  private _movedValues: (number | undefined)[] = []; // values of the handles that the user moves or pushes
  private _isPlaced = true; // false when the user moves a handle where it may not stay

  static override styles = css`
    * {
      box-sizing: border-box;
    }
    .valuesbar {
      display: flex;
      align-items: flex-start;
      width: 100%;
      color: var(--primary-text-color);
      font-size: var(--flex-slider-card-barvalues-font-size);
      /* outline: 1px solid green; /* Debugging border */
    }
    .valuesbar.large-text {
      font-size: calc(
        var(--flex-slider-card-barvalues-font-size) +
          var(--flex-slider-card-barvalues-font-size)
      );
    }
    .valuesbar.reference {
      color: var(--secondary-text-color);
    }
    .valuesbar.single-handle {
      justify-content: center;
    }
    .valuesbar.multi-handle {
      justify-content: space-between;
    }
    .editing {
      color: var(--primary-color);
      font-style: italic;
    }
    .warning {
      color: var(--warning-color);
    }
    :host([inactive]) .valuesbar,
    :host([inactive]) .valuesbar.reference,
    :host([inactive]) .editing,
    :host([inactive]) .warning {
      color: var(--disabled-text-color);
    }
  `;

  /****************************************************/
  /* Public methods - Lit Element                     */
  /****************************************************/

  protected override render() {
    debuglog("rendering values bar");

    if (!this.config || !this.config.entitiesExist()) {
      return nothing;
    }

    if (!this.config.hasValuesBar && !this.config.hasReferenceValuesBar) {
      return nothing;
    }

    if (this.config.hasReferenceValuesBar) {
      const valuesBarClass = `valuesbar single-handle reference${this.config.hasReferenceValuesBarTextLarge ? " large-text" : ""}`;
      return html`
        <div class=${valuesBarClass}>
          <span>${this._getReferenceValue()}</span>
        </div>
      `;
    }

    const handlesToDisplay = Array.from(
      { length: this.config.entityCount },
      (_, index) => index
    );

    if (this.config.direction === "rtl") {
      handlesToDisplay.reverse();
    }

    const valuesBarClass =
      this.config.entityCount <= 1
        ? "valuesbar single-handle"
        : "valuesbar multi-handle";

    return html`
      <div class=${valuesBarClass}>
        ${handlesToDisplay.map(
          (handle) => html`
            <span>
              <span class=${this._getValueClass(handle)}>
                ${this._getHandleValue(handle)}
              </span>
            </span>
          `
        )}
      </div>
    `;
  }

  /****************************************************/
  /* Public methods - Values Bar                      */
  /****************************************************/

  public setMode: FlexSliderCardValuesBarSetModeCallback = (mode, handle) => {
    this._mode = mode;
    this._handle = handle !== undefined ? handle : null;
    if (
      mode === FlexSliderCardValuesBarMode.USERUPDATE &&
      handle === undefined
    ) {
      throw new Error("Handle must be provided when mode is 'userupdate'");
    }
    if (mode === FlexSliderCardValuesBarMode.DEFAULT) {
      this._handle = null;
      this._movedValues = [];
    }
    this.requestUpdate();
  };

  public setValue: FlexSliderCardValuesBarSetValueCallback = (
    values,
    isPlaced = true
  ) => {
    if (this._mode !== FlexSliderCardValuesBarMode.USERUPDATE) {
      return;
    }
    this._isPlaced = isPlaced;
    this._movedValues = values;
    this.requestUpdate();
  };

  /****************************************************/
  /* Private methods - Values Bar                     */
  /****************************************************/

  private _isEditing(handle: number): boolean {
    return (
      this._mode === FlexSliderCardValuesBarMode.USERUPDATE &&
      this._handle === handle
    );
  }
  private _getValueClass(handle: number): string {
    // As shown: with the values being changed by the user
    const values = this.values.map(
      (value, index) => this._movedValues[index] ?? value
    );
    const isChosenByUser =
      this._isEditing(handle) &&
      this._movedValues[handle] !== undefined &&
      this._isPlaced;
    if (this.config?.hasWarning(handle, values, isChosenByUser)) {
      return "warning";
    }
    return this._isEditing(handle) ? "editing" : "";
  }
  private _getHandleValue(handle: number): string {
    if (!this.config) {
      throw new Error("Config not initialized");
    }

    const movedValue = this._movedValues[handle];
    return this.config.entities[handle].toText(
      movedValue ?? this.values[handle],
      this.config.nbdigitsValuesBar,
      this.config.unitValuesBar,
      this.config.showTextValuesBar,
      this._isEditing(handle) && movedValue !== undefined
    );
  }

  private _getReferenceValue(): string {
    if (!this.config) {
      throw new Error("Config not initialized");
    }

    return this.config.referenceEntity.toText(
      this.config.referenceEntity.sliderValue ?? this.config.min,
      this.config.nbdigitsValuesBar,
      this.config.referenceUnit,
      true
    );
  }
}
