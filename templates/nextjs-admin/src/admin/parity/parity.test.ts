import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import * as admin from "../index";
import list from "./react-admin-5.15.7.json";

// 아직 @/admin이 내지 않는 1:1 이름이다. 각 Task가 이름을 내면서 자기 줄을 지운다(D3).
const pendingNames: string[] = [
  // Task 3
  "Button",
  "IconButtonWithTooltip",
  "RefreshButton",
  "RefreshIconButton",
  "CloneButton",
  "SkipNavigationButton",
  "PrevNextButtons",
  "SortButton",
  "SelectAllButton",
  // Task 4
  "UpdateButton",
  "UpdateWithConfirmButton",
  "UpdateWithUndoButton",
  "BulkUpdateButton",
  "BulkUpdateWithConfirmButton",
  "BulkUpdateWithUndoButton",
  "BulkExportButton",
  "DeleteWithConfirmButton",
  "DeleteWithUndoButton",
  "BulkDeleteWithConfirmButton",
  "BulkDeleteWithUndoButton",
  // Task 5
  "BooleanField",
  "ChipField",
  "EmailField",
  "NumberField",
  "UrlField",
  "FunctionField",
  "WrapperField",
  "TextArrayField",
  "RecordField",
  "RichTextField",
  "removeTags",
  "FileField",
  "ImageField",
  "LinearProgress",
  // Task 6
  "ArrayField",
  "SingleFieldList",
  "ReferenceArrayField",
  "ReferenceArrayFieldView",
  "ReferenceFieldView",
  "ReferenceManyField",
  "ReferenceManyCount",
  "ReferenceOneField",
  "Count",
  "TranslatableFields",
  "TranslatableFieldsTab",
  "TranslatableFieldsTabContent",
  // Task 7
  "BooleanInput",
  "NullableBooleanInput",
  "NumberInput",
  "PasswordInput",
  "DateInput",
  "DateTimeInput",
  "TimeInput",
  "RadioButtonGroupInput",
  "CheckboxGroupInput",
  "SelectArrayInput",
  "TextArrayInput",
  "InputHelperText",
  "LoadingInput",
  "ResettableTextField",
  // Task 8
  "AutocompleteInput",
  "AutocompleteArrayInput",
  "ReferenceInput",
  "ReferenceArrayInput",
  "ReferenceError",
  // Task 9
  "ArrayInput",
  "SimpleFormIterator",
  "SimpleFormIteratorItem",
  "AddItemButton",
  "RemoveItemButton",
  "ReOrderButtons",
  "TranslatableInputs",
  "TranslatableInputsTab",
  "TranslatableInputsTabs",
  "TranslatableInputsTabContent",
  // Task 10
  "FileInput",
  "ImageInput",
  "ImageInputPreview",
  // Task 11
  "RichTextInput",
  "RichTextInputToolbar",
  "DefaultEditorOptions",
  "TiptapEditorContext",
  "TiptapEditorProvider",
  "useTiptapEditor",
  "useEditorSelection",
  "FormatButtons",
  "ListButtons",
  "AlignmentButtons",
  "LinkButtons",
  "QuoteButtons",
  "ClearButtons",
  "LevelSelect",
  "ImageButtons",
  "ColorButtons",
  "InPlaceEditor",
  // Task 12
  "TabbedForm",
  "FormTab",
  "FormTabHeader",
  "TabbedFormTabs",
  "TabbedFormView",
  "findTabsWithErrors",
  "getTabbedFormTabFullPath",
  "TabbedShowLayout",
  "Tab",
  "TabbedShowLayoutTabs",
  "getShowLayoutTabFullPath",
  "CreateActions",
  "EditActions",
  "ShowActions",
  // Task 13
  "SimpleList",
  "SimpleListLoading",
  "InfiniteList",
  "InfinitePagination",
  "Placeholder",
  "ListActions",
  "PaginationActions",
  "Filter",
  "FilterList",
  "FilterListItem",
  "FilterListSection",
  "FilterLiveSearch",
  "FilterButtonMenuItem",
  "FilterFormBase",
  "FilterFormInput",
  // Task 14
  "SavedQueriesList",
  "SavedQueryFilterListItem",
  "AddSavedQueryDialog",
  "AddSavedQueryIconButton",
  "RemoveSavedQueryDialog",
  "RemoveSavedQueryIconButton",
  // Task 15
  "DataTableBody",
  "DataTableHead",
  "DataTableRow",
  "DataTableCell",
  "DataTableHeadCell",
  "DataTableLoading",
  "DataTableColumn",
  "DataTableNumberColumn",
  "ExpandRowButton",
  "ColumnsButton",
  "ColumnsSelector",
  "ColumnsSelectorItem",
  "SelectPageCheckbox",
  "SelectRowCheckbox",
  "BulkActionsToolbar",
  // Task 16
  "Configurable",
  "FieldToggle",
  "FieldsSelector",
  "Inspector",
  "InspectorButton",
  "InspectorRoot",
  "PageTitleConfigurable",
  "PageTitleEditor",
  "SimpleFormConfigurable",
  "SimpleListConfigurable",
  // Task 17
  "Datagrid",
  "DatagridBody",
  "DatagridCell",
  "DatagridHeader",
  "DatagridHeaderCell",
  "DatagridLoading",
  "DatagridRow",
  "PureDatagridBody",
  "PureDatagridRow",
  "useDatagridContext",
  "SelectColumnsButton",
  "DatagridInput",
  "DatagridConfigurable",
  // Task 18
  "DashboardMenuItem",
  "MenuItemLink",
  "ResourceMenuItem",
  "ResourceMenuItems",
  "SidebarToggleButton",
  "LoadingIndicator",
  "LoadingPage",
  "CheckForApplicationUpdate",
  "ApplicationUpdatedNotification",
  "Offline",
  "Link",
  "KeyboardShortcut",
  "useMediaQuery",
  "AuthCallback",
  "AuthError",
  "AuthLayout",
  "LoginWithEmail",
  // Task 19
  "EditGuesser",
  "EditGuesserView",
  "ListGuesser",
  "ListGuesserView",
  "ShowGuesser",
  "ShowGuesserView",
  "editFieldTypes",
  "listFieldTypes",
  "showFieldTypes",
];

// 문서 예제 테스트가 아직 없는 컴포넌트다(D4). 예제를 더하면서 이름을 지운다.
const pendingExamples: string[] = [];

const entry = admin as Record<string, unknown>;
const listed = [...list.components, ...list.hooks, ...list.exports];
const adminDir = join(import.meta.dirname, "..");
const testSources = readdirSync(adminDir, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".test.tsx"))
  .map((file) => readFileSync(join(adminDir, file), "utf8"));

const hasExample = (name: string, sources: string[]) =>
  sources.some((source) => source.includes(`"${name} 문서 예제`));
const missingExamples = (names: string[], sources = testSources) =>
  names.filter((name) => !hasExample(name, sources));
// pendingNames에 남은 컴포넌트는 아직 내지 않아 검사하지 않는다.
const exampleTargets = list.components.filter(
  (name) => !pendingNames.includes(name) && !pendingExamples.includes(name),
);

describe("react-admin 5.15.7 1:1 목록", () => {
  it("1:1 목록의 이름은 pendingNames를 빼고 모두 @/admin에서 나온다", () => {
    for (const name of listed.filter((name) => !pendingNames.includes(name))) {
      expect(entry[name], name).toBeDefined();
    }
  });

  it("pendingNames의 이름은 목록에 있고 아직 @/admin에 없다", () => {
    expect(new Set(pendingNames).size).toBe(pendingNames.length);
    for (const name of pendingNames) {
      expect(listed, name).toContain(name);
      expect(entry[name], name).toBeUndefined();
    }
  });

  it("제외한 이름은 목록에 없고 이유가 비어 있지 않다", () => {
    for (const [name, reason] of Object.entries(list.excluded)) {
      expect(listed, name).not.toContain(name);
      expect(reason.trim(), name).not.toBe("");
    }
  });

  it("목록에는 중복이 없고 정렬돼 있다", () => {
    expect(new Set(listed).size).toBe(listed.length);
    for (const names of [list.components, list.hooks, list.exports, Object.keys(list.excluded)]) {
      expect(names).toEqual([...names].sort());
    }
  });

  it("목록 개수는 react-admin 5.15.7 원본에서 뽑은 수와 같다", () => {
    expect([
      list.components.length,
      list.hooks.length,
      list.exports.length,
      Object.keys(list.excluded).length,
    ]).toEqual([130, 60, 135, 98]);
  });

  it("컴포넌트는 pendingNames·pendingExamples·예제 검사 대상으로 겹치지 않게 나뉜다", () => {
    expect(new Set(pendingExamples).size).toBe(pendingExamples.length);
    for (const name of pendingExamples) {
      expect(list.components, name).toContain(name);
      expect(pendingNames, name).not.toContain(name);
    }
    const pendingComponents = list.components.filter((name) => pendingNames.includes(name));
    expect(exampleTargets.length + pendingComponents.length + pendingExamples.length).toBe(
      list.components.length,
    );
  });

  it("문서 색인 컴포넌트는 문서 예제 테스트가 있다", () => {
    expect(testSources.length).toBeGreaterThan(0);
    expect(exampleTargets.length).toBeGreaterThan(0);
    expect(missingExamples(exampleTargets)).toEqual([]);
  });

  it("pendingExamples의 이름은 아직 문서 예제 테스트가 없다", () => {
    expect(missingExamples(pendingExamples)).toEqual(pendingExamples);
  });

  it("대조: 예제가 없는 이름은 찾지 못하고, 정확한 제목만 찾는다", () => {
    expect(missingExamples(["__ParityControl__"])).toEqual(["__ParityControl__"]);
    expect(missingExamples(["X"], ['it("X 문서 예제: 보인다")'])).toEqual([]);
    expect(missingExamples(["X"], ['it("XY 문서 예제: 보인다")'])).toEqual(["X"]);
  });
});
