import { Injectable } from "@nestjs/common";
import { ApiError } from "../../core/jsonapi/errors.js";
import { PERMISSION_CODES, isPermissionCode } from "../../core/security/permissions.js";
import {
  collectionDocument,
  resourceObject,
  type CollectionDocument,
} from "../../core/jsonapi/document.js";
import type { ParsedQuery } from "../../core/jsonapi/query.js";
import { permissionAttributes } from "./permissions.js";
import { listPermissions } from "./operations.js";
@Injectable()
export class RolesService {
  permissions(query: ParsedQuery, search: string): CollectionDocument {
    const { id } = query.filter;
    const codes = [...PERMISSION_CODES]
      .filter((code) => !Array.isArray(id) || id.includes(code))
      .sort();
    if (query.sort[0]?.descending) codes.reverse();
    const offset = (query.page.number - 1) * query.page.size;
    const data = codes.slice(offset, offset + query.page.size).map((code) => {
      const attributes = permissionAttributes(code);
      const fields = query.fields.permissions;
      return resourceObject(
        "permissions",
        code,
        fields === undefined
          ? attributes
          : Object.fromEntries(Object.entries(attributes).filter(([key]) => fields.includes(key))),
      );
    });
    return collectionDocument(data, {
      total: codes.length,
      page: query.page,
      path: listPermissions.path,
      search,
    });
  }
  permission(id: string, query: ParsedQuery) {
    if (!isPermissionCode(id))
      throw new ApiError({
        status: 404,
        code: "resource.not_found",
        title: "권한이 없다",
        detail: `Permission ${id} does not exist.`,
      });
    const attributes = permissionAttributes(id);
    const fields = query.fields.permissions;
    return {
      data: resourceObject(
        "permissions",
        id,
        fields === undefined
          ? attributes
          : Object.fromEntries(Object.entries(attributes).filter(([key]) => fields.includes(key))),
      ),
    };
  }
}
