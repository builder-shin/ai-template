import { ImageField, ReferenceField, useRecordContext } from "@/admin";

// gen:resource: 고칠 곳 — files 관계가 없으면 이 파일과 ImageInput을 지운다
/** 저장된 커버 id를 미리보기 레코드 { id }로 둔다. 새로 고른 파일 값은 그대로다. */
export const toImageValue = (value: unknown) => (typeof value === "string" ? { id: value } : value);

export const imageAccept = { "image/*": [] };

/** 새 파일은 객체 URL을, 저장된 파일은 files의 meta.downloadUrl을 보인다. */
export function CoverPreview() {
  const record = useRecordContext();
  if (record?.rawFile) return <ImageField source="src" title="title" />;
  return (
    <ReferenceField source="id" reference="files" link={false}>
      <ImageField source="meta.downloadUrl" title="filename" />
    </ReferenceField>
  );
}
