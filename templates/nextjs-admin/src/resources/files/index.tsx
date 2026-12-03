import { resourceIcons, type ResourceProps } from "@/admin";
import { FileList } from "./FileList";
import { FileShow } from "./FileShow";

export { filesDeclaration } from "./resource";

export const files: ResourceProps = {
  name: "files",
  list: FileList,
  show: FileShow,
  recordRepresentation: "filename",
  icon: resourceIcons.folder,
  options: { group: "content" },
};
