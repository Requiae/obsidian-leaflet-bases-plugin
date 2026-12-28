import {
	PropertyRenderContext,
	PropertyWidget,
	PropertyWidgetComponentBase,
} from "obsidian-typings";
import { Constants as C } from "@plugin/constants";
import { t } from "@plugin/i18n/locale";
import { MarkerObject } from "@plugin/types";
import { isArray } from "@plugin/util";
import { SchemaValidator } from "@plugin/validation/schemaValidators";
import { MarkerAddComponent } from "./markerAdd";
import { MarkerValueComponent } from "./markerValue";

export const markerWidget: PropertyWidget<MarkerPropertyWidgetComponent> = {
	type: C.property.marker.identifier,
	name: () => t("marker.name"),
	icon: C.property.marker.icon,
	validate: validateMarkerPropertyValue,
	render: (element: HTMLElement, value: unknown, ctx: PropertyRenderContext) =>
		new MarkerPropertyWidgetComponent(
			element,
			validateMarkerPropertyValue(value) ? value : [],
			ctx,
		),
	reservedKeys: [C.property.marker.identifier],
};

function validateMarkerPropertyValue(propertyValue: unknown): propertyValue is MarkerObject[] {
	return isArray(propertyValue, SchemaValidator.marker);
}

class MarkerPropertyWidgetComponent implements PropertyWidgetComponentBase {
	containerEl: HTMLElement;
	type = C.property.marker.identifier;

	listComponent: HTMLUListElement;
	innerComponents: MarkerValueComponent[] = [];
	addComponent: MarkerAddComponent | undefined;

	constructor(
		public element: HTMLElement,
		public value: MarkerObject[],
		public ctx: PropertyRenderContext,
	) {
		this.containerEl = this.element.createDiv();

		this.listComponent = activeWindow.createEl("ul");
		this.listComponent.addClass("leaflet-map-property-tag-list");
		this.containerEl.appendChild(this.listComponent);

		this.updateChildren();
	}

	finishPopoverEdit(): void {
		// Since Obsidian 1.16.2 this function gets called when unloading the component.
		this.unload();
	}

	unload(): void {
		this.unloadChildren();
		this.containerEl.remove();
	}

	focus(): void {
		this.onFocus();
	}

	onFocus(): void {}

	setValue(value: unknown): void {
		if (!validateMarkerPropertyValue(value)) return;
		this.value = value;
		this.ctx.onChange(value);

		this.updateChildren();
	}

	private pushValue(markerObject: MarkerObject) {
		const copy = this.value.slice();
		copy.push(markerObject);
		this.setValue(copy);
	}

	private updateValueAtIndex(markerObject: MarkerObject, index: number) {
		// es2023 .toSplice() is not available so we copy, then splice
		const copy = this.value.slice();
		copy.splice(index, 1, markerObject);
		this.setValue(copy);
	}

	private removeValueAtIndex(index: number) {
		// es2023 .toSplice() is not available so we copy, then splice
		const copy = this.value.slice();
		copy.splice(index, 1);
		this.setValue(copy);
	}

	private unloadChildren(): void {
		this.innerComponents.forEach((component) => component.unload());
		this.innerComponents = [];
		this.listComponent.replaceChildren();
		this.addComponent?.unload();
	}

	private updateChildren(): void {
		this.unloadChildren();

		for (const [index, markerObject] of this.value.entries()) {
			const tagEl = new MarkerValueComponent(this.ctx.app, this.listComponent, markerObject);
			tagEl.onChange((value) => this.updateValueAtIndex(value, index));
			tagEl.onDelete(() => this.removeValueAtIndex(index));
			this.innerComponents.push(tagEl);
		}

		this.addComponent = new MarkerAddComponent(this.ctx.app, this.listComponent);
		this.addComponent.onChange((value) => this.pushValue(value));
	}
}
