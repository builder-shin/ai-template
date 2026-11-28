import type { InferredElement, InferredType, InferredTypeMap } from "ra-core";
import { Children, isValidElement, type ComponentType, type ReactNode } from "react";
import { SimpleShowLayout } from "../detail/SimpleShowLayout";
import { ArrayField } from "../field/ArrayField";
import { BooleanField } from "../field/BooleanField";
import { ChipField } from "../field/ChipField";
import { DateField } from "../field/DateField";
import { EmailField } from "../field/EmailField";
import { NumberField } from "../field/NumberField";
import { ReferenceArrayField } from "../field/ReferenceArrayField";
import { ReferenceField } from "../field/ReferenceField";
import { RichTextField } from "../field/RichTextField";
import { SingleFieldList } from "../field/SingleFieldList";
import { TextArrayField } from "../field/TextArrayField";
import { TextField } from "../field/TextField";
import { UrlField } from "../field/UrlField";
import { SimpleForm } from "../form/SimpleForm";
import { ArrayInput } from "../input/ArrayInput/ArrayInput";
import { SimpleFormIterator } from "../input/ArrayInput/SimpleFormIterator";
import { BooleanInput } from "../input/BooleanInput";
import { DateInput } from "../input/DateInput";
import { NumberInput } from "../input/NumberInput";
import { ReferenceArrayInput } from "../input/ReferenceArrayInput";
import { ReferenceInput } from "../input/ReferenceInput";
import { SelectInput } from "../input/SelectInput";
import { TextArrayInput } from "../input/TextArrayInput";
import { TextInput } from "../input/TextInput";
import { DataTable } from "../list/DataTable";

/** 추측기가 요소에 주는 props(ra-core inferElementFromValues). */
interface Inferred {
  source: string;
  reference?: string;
  children?: ReactNode;
}

// ra-core InferredType.component는 props 없는 ComponentType이라 추측 props를 받는 부품을 맞춰 넣는다.
const type = (
  component: ComponentType<Inferred>,
  representation: NonNullable<InferredType["representation"]>,
): InferredType => ({ component: component as ComponentType, representation });

const firstSource = (children: ReactNode) => {
  const [first] = Children.toArray(children);
  return isValidElement<{ source?: string }>(first) ? first.props.source : undefined;
};

/** ListGuesser의 형 대응. react-admin listFieldTypes와 같다. */
export const listFieldTypes: InferredTypeMap = {
  table: type(
    (props) => <DataTable {...props} />,
    (_props, children: InferredElement[]) => `        <DataTable>
${children.map((child) => `            ${child.getRepresentation()}`).join("\n")}
        </DataTable>`,
  ),
  array: type(
    ({ children, ...props }) => (
      <DataTable.Col {...props}>
        <ArrayField {...props}>
          <SingleFieldList>
            <ChipField source={firstSource(children) ?? ""} />
          </SingleFieldList>
        </ArrayField>
      </DataTable.Col>
    ),
    (props: Inferred, children: InferredElement[]) =>
      `<DataTable.Col source="${props.source}">
                <ArrayField source="${props.source}">
                    <SingleFieldList>
                        <ChipField source="${children.length > 0 && (children[0]?.getProps() as Inferred).source}" />
                    </SingleFieldList>
                </ArrayField>
            </DataTable.Col>`,
  ),
  scalar_array: type(
    (props) => (
      <DataTable.Col {...props}>
        <TextArrayField {...props} />
      </DataTable.Col>
    ),
    (props: Inferred) =>
      `<DataTable.Col source="${props.source}">
                <TextArrayField source="${props.source}" />
            </DataTable.Col>`,
  ),
  boolean: type(
    (props) => (
      <DataTable.Col {...props}>
        <BooleanField {...props} />
      </DataTable.Col>
    ),
    (props: Inferred) =>
      `<DataTable.Col source="${props.source}">
                <BooleanField source="${props.source}" />
            </DataTable.Col>`,
  ),
  date: type(
    (props) => (
      <DataTable.Col {...props}>
        <DateField {...props} />
      </DataTable.Col>
    ),
    (props: Inferred) =>
      `<DataTable.Col source="${props.source}">
                <DateField source="${props.source}" />
            </DataTable.Col>`,
  ),
  email: type(
    (props) => (
      <DataTable.Col {...props}>
        <EmailField {...props} />
      </DataTable.Col>
    ),
    (props: Inferred) =>
      `<DataTable.Col source="${props.source}">
                <EmailField source="${props.source}" />
            </DataTable.Col>`,
  ),
  id: type(
    (props) => <DataTable.Col {...props} />,
    (props: Inferred) => `<DataTable.Col source="${props.source}" />`,
  ),
  number: type(
    DataTable.NumberCol,
    (props: Inferred) => `<DataTable.NumberCol source="${props.source}" />`,
  ),
  reference: type(
    (props) => (
      <DataTable.Col {...props}>
        <ReferenceField {...props} reference={props.reference ?? ""} />
      </DataTable.Col>
    ),
    (props: Inferred) =>
      `<DataTable.Col source="${props.source}">
                <ReferenceField source="${props.source}" reference="${props.reference}" />
            </DataTable.Col>`,
  ),
  referenceChild: type(
    () => <TextField source="id" />,
    () => `<TextField source="id" />`,
  ),
  referenceArray: type(
    (props) => (
      <DataTable.Col {...props}>
        <ReferenceArrayField {...props} reference={props.reference ?? ""} />
      </DataTable.Col>
    ),
    (props: Inferred) =>
      `<DataTable.Col source="${props.source}">
                <ReferenceArrayField source="${props.source}" reference="${props.reference}" />
            </DataTable.Col>`,
  ),
  referenceArrayChild: type(
    () => (
      <SingleFieldList>
        <ChipField source="id" />
      </SingleFieldList>
    ),
    () =>
      `<SingleFieldList>
                <ChipField source="id" />
            </SingleFieldList>`,
  ),
  richText: undefined, // 목록 표에는 서식 있는 글을 보이지 않는다(react-admin과 같다).
  string: type(DataTable.Col, (props: Inferred) => `<DataTable.Col source="${props.source}" />`),
  url: type(
    (props) => (
      <DataTable.Col {...props}>
        <UrlField {...props} />
      </DataTable.Col>
    ),
    (props: Inferred) =>
      `<DataTable.Col source="${props.source}">
                <UrlField source="${props.source}" />
            </DataTable.Col>`,
  ),
};

/** `<Name source="..." />` 한 줄 표현. */
const simple = (name: string) => (props: Inferred) => `<${name} source="${props.source}" />`;
const referenceLine = (name: string) => (props: Inferred) =>
  `<${name} source="${props.source}" reference="${props.reference}" />`;

/** ShowGuesser의 형 대응. react-admin showFieldTypes와 같다. */
export const showFieldTypes: InferredTypeMap = {
  show: type(
    (props) => <SimpleShowLayout {...props}>{props.children}</SimpleShowLayout>,
    (_props, children: InferredElement[]) => `        <SimpleShowLayout>
${children.map((child) => `            ${child.getRepresentation()}`).join("\n")}
        </SimpleShowLayout>`,
  ),
  array: type(
    ({ children, ...props }) => {
      const items = Children.toArray(children);
      return (
        <ArrayField {...props}>
          <DataTable>
            {items.length > 0
              ? items.map((child, index) =>
                  isValidElement<{ source: string }>(child) ? (
                    <DataTable.Col key={index} {...child.props}>
                      {child}
                    </DataTable.Col>
                  ) : null,
                )
              : children}
          </DataTable>
        </ArrayField>
      );
    },
    (props: Inferred, children: InferredElement[]) =>
      `<ArrayField source="${props.source}">
                <DataTable>
                    ${children
                      .map(
                        (
                          child,
                        ) => `<DataTable.Col source="${(child.getProps() as Inferred).source}">
                        ${child.getRepresentation()}
                    </DataTable.Col>`,
                      )
                      .join("\n                    ")}
                </DataTable>
            </ArrayField>`,
  ),
  scalar_array: type(TextArrayField, simple("TextArrayField")),
  boolean: type(BooleanField, simple("BooleanField")),
  date: type(DateField, simple("DateField")),
  email: type(EmailField, simple("EmailField")),
  id: type(TextField, simple("TextField")),
  number: type(NumberField, simple("NumberField")),
  reference: type(
    (props) => <ReferenceField {...props} reference={props.reference ?? ""} />,
    referenceLine("ReferenceField"),
  ),
  referenceChild: type(
    ({ source = "id", ...props }) => <TextField source={source} {...props} />,
    () => `<TextField source="id" />`,
  ),
  referenceArray: type(
    (props) => <ReferenceArrayField {...props} reference={props.reference ?? ""} />,
    referenceLine("ReferenceArrayField"),
  ),
  referenceArrayChild: type(
    () => (
      <SingleFieldList>
        <ChipField source="id" />
      </SingleFieldList>
    ),
    () => `<SingleFieldList><ChipField source="id" /></SingleFieldList>`,
  ),
  richText: type(RichTextField, simple("RichTextField")),
  string: type(TextField, simple("TextField")),
  url: type(UrlField, simple("UrlField")),
};

/** EditGuesser의 형 대응. react-admin editFieldTypes와 같다. */
export const editFieldTypes: InferredTypeMap = {
  form: type(
    (props) => <SimpleForm {...props}>{props.children}</SimpleForm>,
    (_props, children: InferredElement[]) => `        <SimpleForm>
${children.map((child) => `            ${child.getRepresentation()}`).join("\n")}
        </SimpleForm>`,
  ),
  array: type(
    ({ children, ...props }) => (
      <ArrayInput {...props}>
        <SimpleFormIterator>{children}</SimpleFormIterator>
      </ArrayInput>
    ),
    (props: Inferred, children: InferredElement[]) =>
      `<ArrayInput source="${props.source}"><SimpleFormIterator>${children
        .map((child) => child.getRepresentation())
        .join("\n")}</SimpleFormIterator></ArrayInput>`,
  ),
  scalar_array: type(TextArrayInput, simple("TextArrayInput")),
  boolean: type(BooleanInput, simple("BooleanInput")),
  date: type(DateInput, simple("DateInput")),
  email: type(TextInput, simple("TextInput")),
  id: type(TextInput, simple("TextInput")),
  number: type(NumberInput, simple("NumberInput")),
  reference: type(
    (props) => <ReferenceInput {...props} reference={props.reference ?? ""} />,
    referenceLine("ReferenceInput"),
  ),
  referenceArray: type(
    (props) => <ReferenceArrayInput {...props} reference={props.reference ?? ""} />,
    referenceLine("ReferenceArrayInput"),
  ),
  referenceArrayChild: type(
    (props) => <SelectInput optionText="id" {...props} />,
    () => `<SelectInput optionText="id" />`,
  ),
  richText: type(TextInput, simple("TextInput")),
  string: type(TextInput, simple("TextInput")),
  url: type(TextInput, simple("TextInput")),
};
