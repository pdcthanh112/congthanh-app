import { Component, EventEmitter, Input, OnInit, Output, inject } from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { errorMessage } from "../core/errors";
import { CatalogApiService } from "./catalog-api.service";
import { ATTRIBUTE_DATA_TYPES, AttributeGroup, DATA_TYPE_LABELS, ProductAttributeDef } from "./catalog.models";
import { NoticeService } from "./notice.service";

const CODE_PATTERN = /^[a-z][a-z0-9_]{0,63}$/;

@Component({
  selector: "app-attribute-form",
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" class="card grid">
      <label
        >Name
        <input formControlName="name" maxlength="255" />
        @if (form.controls.name.touched && form.controls.name.invalid) {
          <small class="error">Required</small>
        }
      </label>
      <label
        >Code
        <input formControlName="code" maxlength="64" />
        @if (form.controls.code.invalid) {
          <small class="error">Lowercase letters, digits and _, starting with a letter</small>
        }
        @if (form.errors?.["codeNeeded"]) {
          <small class="error">Filterable attributes need a code</small>
        }
      </label>
      <label
        >Data type
        <select formControlName="dataType">
          @for (type of dataTypes; track type) {
            <option [value]="type">{{ labels[type] }}</option>
          }
        </select>
      </label>
      <label>Unit <input formControlName="unit" maxlength="16" /></label>
      <label
        >Group
        <select formControlName="groupId">
          <option value="">No group</option>
          @for (g of groups; track g.id) {
            <option [value]="g.id">{{ g.name }}</option>
          }
        </select>
      </label>
      <label>Order <input type="number" formControlName="displayOrder" /></label>
      <label class="inline"><input type="checkbox" formControlName="filterable" /> Use as filter</label>
      <label class="inline"><input type="checkbox" formControlName="searchable" /> Include in search</label>
      @if (allowsOptions()) {
        <label class="wide"
          >Allowed values (one per line, empty = free text)
          <textarea rows="5" formControlName="optionsText"></textarea>
        </label>
      }
      <div class="wide actions">
        <button type="submit" [disabled]="saving">Save</button>
        <button type="button" class="secondary" (click)="closed.emit()">Close</button>
      </div>
    </form>
  `,
})
export class AttributeFormComponent implements OnInit {
  @Input() attribute: ProductAttributeDef | null = null;
  @Input() groups: AttributeGroup[] = [];
  @Output() readonly saved = new EventEmitter<void>();
  @Output() readonly closed = new EventEmitter<void>();

  private readonly api = inject(CatalogApiService);
  private readonly notices = inject(NoticeService);
  readonly dataTypes = ATTRIBUTE_DATA_TYPES;
  readonly labels = DATA_TYPE_LABELS;
  saving = false;

  readonly form = inject(FormBuilder).nonNullable.group(
    {
      name: ["", [Validators.required, Validators.maxLength(255)]],
      code: ["", Validators.pattern(CODE_PATTERN)],
      dataType: ["TEXT" as ProductAttributeDef["dataType"]],
      unit: [""],
      groupId: [""],
      displayOrder: [0],
      filterable: [false],
      searchable: [false],
      optionsText: [""],
    },
    {
      validators: (g) => (g.value.filterable && !String(g.value.code ?? "").trim() ? { codeNeeded: true } : null),
    },
  );

  ngOnInit(): void {
    const a = this.attribute;
    if (!a) return;
    this.form.setValue({
      name: a.name,
      code: a.code ?? "",
      dataType: a.dataType,
      unit: a.unit ?? "",
      groupId: a.groupId === null ? "" : String(a.groupId),
      displayOrder: a.displayOrder,
      filterable: a.filterable,
      searchable: a.searchable,
      optionsText: a.options.join("\n"),
    });
  }

  allowsOptions(): boolean {
    const type = this.form.controls.dataType.value;
    return type === "TEXT" || type === "MULTI_SELECT";
  }

  submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    const options = this.allowsOptions()
      ? v.optionsText
          .split("\n")
          .map((o) => o.trim())
          .filter(Boolean)
      : [];
    this.saving = true;
    this.api
      .saveAttribute({
        id: this.attribute?.id ?? null,
        name: v.name.trim(),
        code: v.code.trim() || null,
        dataType: v.dataType,
        unit: v.unit.trim() || null,
        filterable: v.filterable,
        searchable: v.searchable,
        displayOrder: Number(v.displayOrder) || 0,
        groupId: v.groupId ? String(v.groupId) : null,
        options,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          this.notices.success("Attribute saved");
          this.saved.emit();
        },
        error: (e: unknown) => {
          this.saving = false;
          this.notices.error(errorMessage(e));
        },
      });
  }
}
