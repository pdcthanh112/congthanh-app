export const ATTRIBUTE_DATA_TYPES = ["TEXT", "NUMBER", "BOOLEAN", "MULTI_SELECT"] as const;
export type AttributeDataType = (typeof ATTRIBUTE_DATA_TYPES)[number];

export const DATA_TYPE_LABELS: Record<AttributeDataType, string> = {
  TEXT: "Text",
  NUMBER: "Number",
  BOOLEAN: "Yes/No",
  MULTI_SELECT: "Multi-select",
};

export interface ProductAttributeDef {
  id: string | null;
  code: string | null;
  name: string;
  dataType: AttributeDataType;
  unit: string | null;
  filterable: boolean;
  searchable: boolean;
  displayOrder: number;
  groupId: string | null;
  options: string[];
}

export interface AttributeGroup {
  id: string;
  name: string;
  displayOrder: number;
}

export interface CategoryOption {
  id: string;
  name: string;
}

export interface CategoryTemplateRow {
  attributeId: string;
  name: string;
  dataType: AttributeDataType;
  required: boolean;
  displayOrder: number;
  groupName: string | null;
}

export interface SpecificationGroup {
  name: string | null;
  items: { name: string; value: string }[];
}

export interface AdminProduct {
  id: string;
  name: string;
  version: number;
  specifications: SpecificationGroup[];
}
