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

// 문서 예제 테스트가 아직 없는 컴포넌트다. Task 2가 지운다(D4).
const pendingExamples: string[] = [
  "Admin",
  "AppBar",
  "Authenticated",
  "BulkDeleteButton",
  "CanAccess",
  "Confirm",
  "Create",
  "CreateButton",
  "CustomRoutes",
  "DataTable",
  "DateField",
  "DeleteButton",
  "Edit",
  "EditButton",
  "Empty",
  "FilterButton",
  "FilterForm",
  "FilterLiveForm",
  "Form",
  "FormDataConsumer",
  "Labeled",
  "Layout",
  "List",
  "ListBase",
  "ListButton",
  "LocalesMenuButton",
  "Login",
  "LoginForm",
  "Logout",
  "Menu",
  "Notification",
  "Pagination",
  "RecordRepresentation",
  "RecordsIterator",
  "ReferenceField",
  "Resource",
  "SaveButton",
  "SearchInput",
  "SelectField",
  "SelectInput",
  "Show",
  "ShowButton",
  "Sidebar",
  "SimpleForm",
  "SimpleShowLayout",
  "TextField",
  "TextInput",
  "Title",
  "TitlePortal",
  "ToggleThemeButton",
  "Toolbar",
  "Translate",
  "UserMenu",
  "WithListContext",
  "WithPermissions",
  "WithRecord",
];

const entry = admin as Record<string, unknown>;
const listed = [...list.components, ...list.hooks, ...list.exports];
const adminDir = join(import.meta.dirname, "..");
const testSources = readdirSync(adminDir, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".test.tsx"))
  .map((file) => readFileSync(join(adminDir, file), "utf8"));

const exampleTargets = (pending: string[]) =>
  list.components.filter((name) => !pendingNames.includes(name) && !pending.includes(name));
const missingExamples = (pending: string[]) =>
  exampleTargets(pending).filter(
    (name) => !testSources.some((source) => source.includes(`"${name} 문서 예제`)),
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

  it("문서 색인 컴포넌트는 문서 예제 테스트가 있다", () => {
    // 모든 컴포넌트는 pendingNames·pendingExamples·검사 대상 가운데 정확히 한 곳에 있다.
    const pendingComponents = list.components.filter((name) => pendingNames.includes(name));
    for (const name of pendingExamples) {
      expect(list.components, name).toContain(name);
      expect(pendingNames, name).not.toContain(name);
    }
    expect(exampleTargets(pendingExamples)).toHaveLength(
      list.components.length - pendingComponents.length - pendingExamples.length,
    );
    expect(missingExamples(pendingExamples)).toEqual([]);
  });

  it("대조: pendingExamples에서 이름 하나를 빼면 문서 예제 검사가 실패한다", () => {
    const [removed, ...rest] = pendingExamples;
    expect(removed).toBeDefined();
    expect(missingExamples(rest)).toEqual([removed]);
  });
});
