import type { API as NoUiSliderAPI } from "nouislider";
import noUiSlider, { PipsMode } from "nouislider";
import type { FlexSliderCardConfigMngr } from "./config/flex-slider-card-config-mngr";
import { css, html, LitElement, unsafeCSS } from "lit";
import { customElement, property, query } from "lit/decorators.js";
import { fireEvent } from "custom-card-helpers";
import nouiCss from "nouislider/dist/nouislider.css?inline";
import { stdFlexSliderSliderCardCss } from "./css/std-flex-slider-slider-css";
import { compactFlexSliderSliderCardCss } from "./css/compact-flex-slider-slider-css";
import type { FlexSliderCardFormat } from "./config/flex-slider-card-config-type";
import type {
  FlexSliderCardValuesBarSetModeCallback,
  FlexSliderCardValuesBarSetValueCallback,
} from "./flex-slider-card-valuesbar";
import { FlexSliderCardValuesBarMode } from "./flex-slider-card-valuesbar";
import { getBounds } from "./utils/handles-order";
import { debuglog, minutesToTime } from "./utils/utils";
import { FlexSliderCardEntityType } from "./utils/entity-management";
import {
  CARD_HEIGHT_BASE,
  INTER_CARD,
  COMPACT_TITLE_HEIGHT,
  COMPACT_VERTICAL_CONTAINER_PADDING,
  PRESS_CONFIRM_DELAY_MS,
  STD_TITLE_HEIGHT,
  STD_VERTICAL_CONTAINER_PADDING,
} from "./type/constants";

// Extension de HTMLElement pour typer noUiSlider
export interface NoUiSliderElement extends HTMLElement {
  noUiSlider: NoUiSliderAPI;
}

@customElement("flex-slider-card-slider")
export class FlexSliderCardSlider extends LitElement {
  /****************************************************/
  /* private parameters                               */
  /****************************************************/

  @property({ attribute: false })
  public config!: FlexSliderCardConfigMngr; // reference to the card configuration

  @property({ attribute: false })
  public sliderClass!: FlexSliderCardFormat;

  @property({ type: Boolean })
  // eslint-disable-next-line lit/attribute-names -- kept as is: a new name would change the element
  public forceHeight = false; // reference to the card configuration

  @property({ attribute: false })
  public values: number[] = [0, 100];
  @property({ type: Boolean, reflect: true })
  public inactive = false;
  @property({ type: Boolean, reflect: true })
  public disabled = false;

  private _slider!: NoUiSliderAPI; // reference to the noUiSlider instance
  private _userIsUpdating = false; // true when user is currently dragging the slider, false otherwise
  private _heldHandle: number | null = null; // the handle that the user drags
  private _startPositions: number[] = []; // where the handles were when the user took one
  private _hasMoved = false; // true when the user has moved a handle since the start or the last change
  private _pushedHandles = new Set<number>(); // the handles that the user has pushed with the one that moves
  private _isPlaced = false; // true once this handle has been at a place where it may stay
  private _isSyncing = false; // true when the slider is being updated programmatically, false otherwise
  private _hasMissedValues = false; // true when new values came while the slider could not follow them
  private _isSettingHandles = false; // true when the card itself moves the handles, not the user
  private _valuesBarSetMode: FlexSliderCardValuesBarSetModeCallback | null =
    null;
  private _valuesBarSetValue: FlexSliderCardValuesBarSetValueCallback | null =
    null;
  private _pressStartTime = 0;

  static override styles = css`
    ${unsafeCSS(nouiCss)}

    :host {
      display: block;
      width: 100%;
    }

    * {
      box-sizing: border-box;
    }

    .slider {
      width: 100%;
    }

    .slider.noUi-horizontal,
    .slider.noUi-horizontal * {
      -ms-touch-action: pan-y;
      touch-action: pan-y pinch-zoom;
    }

    .slider.noUi-vertical,
    .slider.noUi-vertical * {
      -ms-touch-action: pan-x;
      touch-action: pan-x pinch-zoom;
    }

    /* noUiSlider writes inline z-index values; keep the mark of the reference above the handles. */
    .slider .noUi-origin.display-reference-origin {
      z-index: 1000 !important;
    }

    /* Its bubble has a handle of its own, hidden, to be below the bubbles of the handles. */
    .slider .noUi-origin.display-reference-origin.reference-bubble-origin {
      z-index: 1 !important;
    }

    .slider .noUi-origin.reference-bubble-origin .noUi-handle {
      background: transparent !important;
    }

    :host([inactive]) .slider.std.noUi-target,
    :host([inactive]) .slider.compact.noUi-target,
    :host([inactive]) .slider.std.noUi-vertical.noUi-target,
    :host([inactive]) .slider.compact.noUi-vertical.noUi-target {
      background: color-mix(in srgb, var(--disabled-color) 24%, transparent);
    }

    :host([inactive]) .slider.std .noUi-connect,
    :host([inactive]) .slider.compact .noUi-connect,
    :host([inactive]) .slider.std.noUi-vertical .noUi-connect,
    :host([inactive]) .slider.compact.noUi-vertical .noUi-connect {
      background: color-mix(
        in srgb,
        var(--disabled-text-color) 35%,
        transparent
      );
    }

    :host([inactive]) .slider.std.noUi-horizontal .noUi-handle,
    :host([inactive]) .slider.std.noUi-vertical .noUi-handle,
    :host([inactive]) .slider.compact.noUi-horizontal .noUi-handle,
    :host([inactive]) .slider.compact.noUi-vertical .noUi-handle {
      background: var(--disabled-text-color);
      border-color: var(--disabled-color);
    }

    :host([inactive]) .slider.std .noUi-tooltip,
    :host([inactive]) .slider.compact .noUi-tooltip {
      background: var(
        --ha-card-background,
        var(--card-background-color, var(--primary-background-color))
      );
      color: var(--disabled-text-color);
      border-color: var(--divider-color);
    }

    :host([inactive]) .slider.std.noUi-horizontal .noUi-marker-large,
    :host([inactive]) .slider.compact.noUi-horizontal .noUi-marker-large,
    :host([inactive]) .slider.std.noUi-vertical .noUi-marker-large,
    :host([inactive]) .slider.compact.noUi-vertical .noUi-marker-large,
    :host([inactive]) .slider.std.noUi-horizontal .noUi-marker-normal,
    :host([inactive]) .slider.compact.noUi-horizontal .noUi-marker-normal,
    :host([inactive]) .slider.std.noUi-vertical .noUi-marker-normal,
    :host([inactive]) .slider.compact.noUi-vertical .noUi-marker-normal {
      background: var(--divider-color);
    }

    :host([inactive]) .slider.std.noUi-horizontal .noUi-value-large,
    :host([inactive]) .slider.compact.noUi-horizontal .noUi-value-large,
    :host([inactive]) .slider.std.noUi-vertical .noUi-value-large,
    :host([inactive]) .slider.compact.noUi-vertical .noUi-value-large,
    :host([inactive]) .slider.std.noUi-vertical .noUi-pips-vertical,
    :host([inactive]) .slider.compact.noUi-vertical .noUi-pips-vertical {
      color: var(--disabled-text-color);
    }

    :host(:not([inactive])) .slider.std .noUi-origin.warning .noUi-handle {
      border-color: var(--warning-color);
    }

    :host(:not([inactive])) .slider.compact .noUi-origin.warning .noUi-handle {
      background: var(--warning-color);
    }

    :host(:not([inactive])) .slider .noUi-origin.warning .noUi-tooltip {
      border-color: var(--warning-color);
    }

    /* Above the parts that it crosses, which must not show through */
    :host(:not([inactive])) .slider .noUi-connect.warning {
      z-index: 2;
      background: color-mix(
        in srgb,
        var(--warning-color) 55%,
        var(--card-background-color, transparent)
      );
    }

    /* noUiSlider overrides */

    ${unsafeCSS(stdFlexSliderSliderCardCss)}
    ${unsafeCSS(compactFlexSliderSliderCardCss)}
  `;

  @query(".slider")
  private accessor _sliderElement!: NoUiSliderElement;

  /****************************************************/
  /* Public methods - Lit Element                     */
  /****************************************************/

  protected override firstUpdated(): void {
    if (!this.config) {
      throw new Error("Config not initialized");
    }

    const pipsValues = Array.from(
      { length: this.config.majorticks },
      (_, i) => (i * 100) / (this.config.majorticks - 1)
    );
    const density =
      100 / ((this.config.majorticks - 1) * (this.config.minorticks + 1));
    const tooltips = this._buildTooltips();

    noUiSlider.create(this._sliderElement, {
      start: this.values,
      orientation: this.config.orientation,
      direction: this.config.direction,
      tooltips: tooltips,
      connect: this.config.connect,
      range: {
        min: this.config.min,
        max: this.config.max,
      },
      step: this.config.step,
      pips: this.config.hasTicks
        ? {
            mode: PipsMode.Positions,
            values: pipsValues,
            density: density,
            format: { to: (value) => this._sliderToPips(value) },
          }
        : undefined,
      behaviour: "unconstrained",
    });
    this._slider = this._sliderElement.noUiSlider; // reference to the noUiSlider instance

    if (this.config.hasReference) {
      const origins = this._slider.getOrigins();
      origins[this.config.entityCount]?.classList.add("ghost-max-origin");
      origins[this.config.entityCount + 1]?.classList.add(
        "display-reference-origin"
      );
      origins[this.config.entityCount + 2]?.classList.add(
        "display-reference-origin",
        "reference-bubble-origin"
      );
    }

    this._syncDisabledState();
    this._syncWarnings();

    this._slider.on("start", (_values: (number | string)[], handle: number) => {
      this._onStart(handle);
    });

    this._slider.on("change", (values: (number | string)[], handle: number) => {
      void this._onChange(values, handle);
    });

    // noUiSlider calls it at once, with the values of the entities
    this._setHandles(() => {
      this._slider.on(
        "update",
        (values: (number | string)[], handle: number) => {
          this._onUpdate(values, handle);
        }
      );
    });

    this._slider.on("end", () => {
      this._onEnd();
    });
  }

  protected override updated(changedProps: Map<string, unknown>): void {
    if (!this._slider) return;

    if (changedProps.has("disabled") || changedProps.has("values")) {
      this._syncDisabledState();
    }
    if (this._userIsUpdating || this._isSyncing) {
      this._hasMissedValues ||= changedProps.has("values");
      this._syncWarnings();
      return;
    }

    if (changedProps.has("values")) {
      this._hasMissedValues = false;
      this._setHandles(() => this._slider.set(this.values, false));
    }
  }

  protected override render() {
    const draggerClass = `${this.config.isDragOnlyBubbles ? "dragonly" : ""}`;
    const verticalLayoutClass =
      this.config.isVertical && this.config.verticalLayout === "mirrored"
        ? " mirrored"
        : "";
    const hasBubbles = this.config.hasBubbles;
    const hasReferenceBubble = this.config.hasReferenceBubble;
    const reservesBubbleSpace = hasBubbles || hasReferenceBubble;

    if (this.config.isVertical) {
      let height: string;
      if (this.forceHeight || this.config.sliderVerticalHeight == null) {
        height = "100%";
      } else {
        const cardHeight =
          CARD_HEIGHT_BASE +
          (this.config.sliderVerticalHeight - 1) *
            (CARD_HEIGHT_BASE + INTER_CARD);
        const titleHeight = this.config.hasTitle
          ? this.config.isStd
            ? STD_TITLE_HEIGHT
            : COMPACT_TITLE_HEIGHT
          : 0;
        const containerPadding = this.config.isStd
          ? STD_VERTICAL_CONTAINER_PADDING
          : COMPACT_VERTICAL_CONTAINER_PADDING;
        const paddingTop = this.config.hasTitle ? 0 : containerPadding;
        const paddingBottom = this.config.hasValuesBar ? 0 : containerPadding;
        height = `calc(${cardHeight - titleHeight - paddingTop - paddingBottom}px - var(--ha-card-border-total, 0px))`;
      }
      return html`
        <div
          class="slider-container ${this.sliderClass} vertical${verticalLayoutClass}"
          style="--height: ${height};"
        >
          <div
            class="slider ${this.sliderClass} ${draggerClass} vertical${verticalLayoutClass}"
          ></div>
        </div>
      `;
    }

    let alignItems: string;
    let height: string;
    let padding: string;
    let marginTop: string;

    if (reservesBubbleSpace && this.config.hasTicks) {
      alignItems = "center";
      height = this.config.isStd ? "67px" : "50px";
      padding = this.config.isStd ? "0px" : "2px";
      marginTop = this.config.isStd ? "-1px" : "0px";
    } else if (reservesBubbleSpace) {
      alignItems = "flex-end";
      height = this.config.isStd ? "43px" : "32px";
      padding = this.config.isStd ? "1px" : "4px";
      marginTop = "0px";
    } else if (this.config.hasTicks) {
      alignItems = "flex-start";
      height = this.config.isStd ? "43px" : "28px";
      padding = this.config.isStd ? "0px" : "2px";
      marginTop = this.config.isStd ? "0px" : "2px";
    } else {
      alignItems = "center";
      height = this.config.isStd ? "20px" : "14px";
      padding = "0px";
      marginTop = "0px";
    }
    return html`
      <div
        class="slider-container ${this.sliderClass}"
        style="
          --align-items: ${alignItems};
          --height: ${height};
          --padding: ${padding};
          --margin-top: ${marginTop};
        "
      >
        <div class="slider ${this.sliderClass} ${draggerClass}"></div>
      </div>
    `;
  }

  /****************************************************/
  /* Methods                                          */
  /****************************************************/
  public isUserUpdating(): boolean {
    return this._userIsUpdating;
  }

  public setCallbacks(
    setModeCallback: FlexSliderCardValuesBarSetModeCallback,
    setValueCallback: FlexSliderCardValuesBarSetValueCallback
  ) {
    this._valuesBarSetMode = setModeCallback;
    this._valuesBarSetValue = setValueCallback;
  }

  /****************************************************/
  /* CallBacks                                        */
  /****************************************************/

  private _emitUserUpdateStateChanged(isUserUpdating: boolean): void {
    this.dispatchEvent(
      new CustomEvent("user-update-state-changed", {
        detail: { isUserUpdating },
        bubbles: true,
        composed: true,
      })
    );
  }

  private _onStart(handle: number): void {
    if (this.disabled) {
      return;
    }

    if (handle >= this.config.entityCount) {
      return;
    }

    debuglog(`slider start ${handle}`);
    this._pressStartTime = Date.now();
    this._heldHandle = handle;
    this._startPositions = this._getPositions();
    this._hasMoved = false;
    this._pushedHandles.clear();
    this._isPlaced = false;

    this._userIsUpdating = true;
    this._emitUserUpdateStateChanged(true);
    this._valuesBarSetMode?.(FlexSliderCardValuesBarMode.USERUPDATE, handle);
  }

  private async _onChange(
    values: (number | string)[],
    handle: number
  ): Promise<void> {
    debuglog("slider change");
    const isChosen = this._hasMoved && this._isPlaced;
    const chosenHandles = new Set([handle, ...this._pushedHandles]);
    this._heldHandle = null;
    this._hasMoved = false;
    this._pushedHandles.clear();
    this._isPlaced = false;
    debuglog(`delay: ${Date.now() - this._pressStartTime}`);
    if (Date.now() - this._pressStartTime < PRESS_CONFIRM_DELAY_MS) {
      this._syncSliderToEntityValues();
      this._valuesBarSetMode?.(FlexSliderCardValuesBarMode.DEFAULT);
      return;
    }

    if (this.disabled) {
      this._valuesBarSetMode?.(FlexSliderCardValuesBarMode.DEFAULT);
      return;
    }

    const { entities } = this.config;
    const currentValues = entities.map((entity) => entity.sliderValue);
    const nextValues = this._getReleasedValues(
      values.map(Number),
      handle,
      chosenHandles
    );
    // Without a value, only the entity of the moved handle changes, even to its last value
    const changedIndexes = entities.flatMap((entity, index) =>
      isChosen &&
      nextValues[index] !== undefined &&
      (entity.hasValue()
        ? currentValues[index] !== nextValues[index]
        : index === handle && entity.isAvailable())
        ? [index]
        : []
    );

    if (changedIndexes.length === 0) {
      this._syncSliderToEntityValues();
      this._valuesBarSetMode?.(FlexSliderCardValuesBarMode.DEFAULT);
      return;
    }

    this._isSyncing = true;
    try {
      if (this.config.handlesBehavior === "unconstrained") {
        await this._commitChangedValues(changedIndexes, nextValues);
      } else {
        await this._commitChangedValuesInOrder(
          currentValues,
          nextValues,
          changedIndexes
        );
      }
    } catch (error) {
      this._syncSliderToEntityValues();
      const message = FlexSliderCardSlider._getErrorMessage(error);
      fireEvent(this, "hass-notification" as any, { message });
    } finally {
      this._isSyncing = false;
      // eslint-disable-next-line no-unsafe-finally -- kept as is: it also hides an error of the lines above
      if (this._userIsUpdating) return;
      // The entities that have just been changed may not have their new value yet
      this._catchUp((index) =>
        changedIndexes.includes(index)
          ? entities[index].sliderValue === currentValues[index]
          : false
      );
      this._valuesBarSetMode?.(FlexSliderCardValuesBarMode.DEFAULT);
    }
  }

  private _onUpdate(values: (number | string)[], handle: number): void {
    debuglog("slider update");
    const numbers: number[] = values.map(Number);
    const editableValues = numbers.slice(0, this.config.entityCount);

    if (handle >= this.config.entityCount) {
      this._showMovedValues(editableValues);
      return;
    }

    if (!this._isSettingHandles) {
      this._hasMoved = true;
      if (!this._isPlaced) {
        const start = this._getPlaceStart(editableValues, handle);
        if (editableValues[handle] < start && this._userIsUpdating) {
          this._syncWarnings();
          this._showMovedValues(editableValues, false);
          return;
        }
        // The keys have no way to go through: they go to the first place
        editableValues[handle] = Math.max(editableValues[handle], start);
        this._isPlaced = true;
      }

      const adjustedValues = this._getAdjustedHandleValues(
        editableValues,
        handle
      );
      if (adjustedValues !== null) {
        this._setHandles(() => {
          adjustedValues.forEach((value, index) => {
            if (value !== numbers[index]) {
              if (index !== handle) {
                this._pushedHandles.add(index);
              }
              this._slider.setHandle(index, value, false, false);
            }
          });
        });
        this._showMovedValues(adjustedValues);
        return;
      }
    }

    if (!this._isSettingHandles) {
      this._syncWarnings();
    }
    this._showMovedValues(editableValues);
  }

  private _onEnd(): void {
    debuglog("slider end");
    this._pressStartTime = 0;
    this._userIsUpdating = false;
    this._emitUserUpdateStateChanged(false);
    if (this._isSyncing) return;
    this._catchUp();
    this._valuesBarSetMode?.(FlexSliderCardValuesBarMode.DEFAULT);
  }

  /****************************************************/
  /* Private methods                                  */
  /****************************************************/

  private static _getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "message" in error &&
      typeof error.message === "string"
    ) {
      return error.message;
    }

    return `Error occurred while updating slider values: ${String(error)}`;
  }

  private _getPositions(): number[] {
    return [this._slider.get()].flat().map(Number);
  }

  /** Show the new values of the handles that the user moves or pushes, not of the others. */
  private _showMovedValues(values: number[], isPlaced = true): void {
    this._valuesBarSetValue?.(
      values.map((value, index) =>
        index === this._heldHandle || value !== this._startPositions[index]
          ? value
          : undefined
      ),
      isPlaced
    );
  }

  /** Move the handles as they are given, even if they are not in order. */
  private _setHandles(setHandles: () => void): void {
    this._isSettingHandles = true;
    try {
      setHandles();
    } finally {
      this._isSettingHandles = false;
    }
    this._syncWarnings();
  }

  private _syncSliderToEntityValues(): void {
    const values = this.config.sliderValues;

    this._hasMissedValues = false;
    this._setHandles(() => this._slider.set(values, false));
    this._valuesBarSetValue?.(values.slice(0, this.config.entityCount));
  }

  /** Show the values that came while the slider could not follow them, except for some handles. */
  private _catchUp(isKept: (index: number) => boolean = () => false): void {
    if (!this._hasMissedValues) {
      return;
    }
    this._hasMissedValues = false;
    const values = this.config.sliderValues.map(
      (value, index) => (isKept(index) ? null : value) // null: the handle stays where it is
    );
    this._setHandles(() => this._slider.set(values as number[], false));
  }

  /**
   * The value of each handle that the user has moved or pushed, undefined for the others.
   * Home Assistant may have changed the others during the move: the chosen values are put in
   * order with their values of now, not with the places where the slider still shows them.
   */
  private _getReleasedValues(
    positions: number[],
    handle: number,
    chosenHandles: Set<number>
  ): (number | undefined)[] {
    const { entities, min, max } = this.config;
    const values = entities.map(({ sliderValue }, index) =>
      chosenHandles.has(index) || sliderValue === undefined
        ? positions[index]
        : Math.min(Math.max(sliderValue, min), max)
    );
    const adjusted = this._getAdjustedHandleValues(values, handle) ?? values;
    return adjusted.map((value, index) =>
      chosenHandles.has(index) || value !== values[index] ? value : undefined
    );
  }

  private async _commitChangedValues(
    changedIndexes: number[],
    nextValues: (number | undefined)[]
  ): Promise<void> {
    for (const index of changedIndexes) {
      // eslint-disable-next-line no-await-in-loop -- one service call at a time
      await this.config.entities[index].setSliderValue(nextValues[index]!);
    }
  }

  private async _commitChangedValuesInOrder(
    currentValues: (number | undefined)[],
    nextValues: (number | undefined)[],
    changedIndexes: number[]
  ): Promise<void> {
    const workingValues = [...currentValues];
    const pendingIndexes = new Set(changedIndexes);
    const commit = async (index: number): Promise<void> => {
      await this.config.entities[index].setSliderValue(nextValues[index]!);
      workingValues[index] = nextValues[index];
      pendingIndexes.delete(index);
    };

    while (pendingIndexes.size > 0) {
      let progressed = false;

      for (const index of Array.from(pendingIndexes)) {
        const [leftValue, rightValue] = getBounds(workingValues, index);
        const targetValue = nextValues[index]!;

        if (leftValue <= targetValue && targetValue <= rightValue) {
          // eslint-disable-next-line no-await-in-loop -- in order, so that the values never cross
          await commit(index);
          progressed = true;
        }
      }

      if (!progressed) {
        // No order avoids it: the values had crossed before the move
        // eslint-disable-next-line no-await-in-loop -- one service call at a time
        await commit([...pendingIndexes][0]);
      }
    }
  }

  /**
   * The first place where the handle may stay. An entity that never had a value has its handle
   * at the start of the slider: it goes there without pushing the handles that it passes.
   */
  private _getPlaceStart(values: number[], handle: number): number {
    const { entities, handlesBehavior } = this.config;
    if (
      handlesBehavior === "unconstrained" ||
      entities[handle].sliderValue !== undefined
    ) {
      return Number.NEGATIVE_INFINITY;
    }
    const [start] = getBounds(
      values.map((value, index) =>
        entities[index].sliderValue === undefined ? undefined : value
      ),
      handle
    );
    return start;
  }

  private _getAdjustedHandleValues(
    values: number[],
    handle: number
  ): number[] | null {
    const { entities, handlesBehavior } = this.config;
    if (
      handlesBehavior === "unconstrained" ||
      !entities[handle].isAvailable()
    ) {
      return null;
    }

    const isFlexible = handlesBehavior === "flexible";
    const nextValues = [...values];

    // A handle that cannot be pushed stops the others, if its value is known
    const [leftBound, rightBound] = getBounds(
      values.map((value, index) =>
        entities[index].sliderValue === undefined ||
        (isFlexible && entities[index].hasValue())
          ? undefined
          : value
      ),
      handle
    );
    nextValues[handle] = Math.min(
      Math.max(nextValues[handle], leftBound),
      rightBound
    );

    if (isFlexible) {
      const moved = nextValues[handle];
      entities.forEach((entity, index) => {
        if (entity.hasValue()) {
          nextValues[index] =
            index < handle
              ? Math.min(nextValues[index], moved)
              : Math.max(nextValues[index], moved);
        }
      });
    }

    return nextValues;
  }

  private _syncDisabledState(): void {
    if (!this._slider) {
      return;
    }

    if (this.disabled) {
      if (this._userIsUpdating) {
        this._userIsUpdating = false;
        this._emitUserUpdateStateChanged(false);
        this._valuesBarSetMode?.(FlexSliderCardValuesBarMode.DEFAULT);
      }
      this._slider.disable();
      return;
    }

    this._slider.enable();
    this.config.entities.forEach((entity, index) => {
      if (!entity.isAvailable()) {
        this._slider.disable(index);
      }
    });
    for (
      let index = this.config.entityCount;
      index < this.values.length;
      index += 1
    ) {
      this._slider.disable(index); // the ones of the reference
    }
  }

  /** The warning color, for the handles where they are now, also during a move. */
  private _syncWarnings(): void {
    const { entities, connect } = this.config;
    const positions = this._getPositions();
    const origins = this._slider.getOrigins();
    entities.forEach((_, index) => {
      origins[index].classList.toggle(
        "warning",
        this.config.hasWarning(
          index,
          positions,
          index === this._heldHandle && this._hasMoved && this._isPlaced
        )
      );
    });

    // noUiSlider only makes an element for the parts that are filled
    const parts = this._sliderElement.querySelectorAll(".noUi-connect");
    connect
      .flatMap((isFilled, index) => (isFilled ? [index] : []))
      .forEach((index, part) => {
        parts[part].classList.toggle(
          "warning",
          this.config.hasWarningBefore(index, positions)
        );
      });
  }

  private _buildTooltips():
    false | ({ to: (value: number) => string } | false)[] {
    if (!this.config.hasBubbles && !this.config.hasReferenceBubble) {
      return false;
    }

    const tooltips: ({ to: (value: number) => string } | false)[] =
      this.config.entities.map((_, index) =>
        this.config.hasBubbles
          ? { to: (value: number) => this._sliderToBubble(value, index) }
          : false
      );

    if (this.config.hasReference) {
      tooltips.push(false, false);
    }
    if (this.config.hasReferenceBubble) {
      tooltips.push({
        to: (value: number) => this._sliderToReferenceBubble(value),
      });
    }

    return tooltips;
  }

  private _sliderToPips(value: number): string {
    let valueToDisplay: string;

    if (
      this.config?.entitytype === FlexSliderCardEntityType.NUMBER ||
      this.config?.entitytype === FlexSliderCardEntityType.COVER
    ) {
      valueToDisplay = Number(value).toFixed(Number(this.config.nbdigitsTicks));
    } else if (this.config?.entitytype === FlexSliderCardEntityType.TIME) {
      valueToDisplay = minutesToTime(value);
    } else {
      throw new Error("Unsupported entity type");
    }

    return valueToDisplay;
  }

  private _sliderToBubble(value: number, handle: number): string {
    return this.config.entities[handle].toText(
      value,
      this.config.nbdigitsBubbles,
      this.config.unitBubbles,
      this.config.showTextBubbles,
      handle === this._heldHandle
    );
  }

  private _sliderToReferenceBubble(value: number): string {
    return this.config.referenceEntity.toText(
      value,
      this.config.nbdigitsBubbles,
      this.config.referenceUnit,
      true
    );
  }
}
