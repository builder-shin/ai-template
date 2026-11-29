import {
  HttpError,
  type DataProvider,
  type Identifier,
  type RaRecord,
  type TranslateFunction,
} from "ra-core";
import { relationKey, type ResourceDeclaration } from "../resource";
import { fetchOrHttpError, toHttpError } from "./errors";
import { listQuery, toDocument, toRecord, type JsonApiResource } from "./jsonapi";
import { uploadFile } from "./upload";

type ResultRecord = any; // 사유: ra-core 메서드는 호출자가 고르는 RecordType 제네릭으로 돌려준다
type CollectionDocument = { data: JsonApiResource[]; meta: { page: { total: number } } };
type ResourceDocument = { data: JsonApiResource };

const mediaType = "application/vnd.api+json";
/** 계약의 filter[id] 개수와 page[size]의 최대값 */
const contractMax = 100;
/**
 * 올린 File의 파일 id. 리소스 저장이 실패해 같은 File로 다시 저장할 때 또 올리지 않는다.
 * 리소스 저장이 성공하면 그 File을 지운다. 업로드가 실패한 File은 넣지 않는다.
 * File 객체가 키라 모듈 전체(모든 dataProvider 인스턴스)가 하나를 쓴다. 폼이 File을 들고 있는 동안만 산다.
 */
const savedUploads = new WeakMap<File, string>();

export interface DataProviderOptions {
  declarations: readonly ResourceDeclaration[];
  translate: TranslateFunction;
  locale: () => string;
  fetch?: typeof fetch;
}

/** ra-core dataProvider. 브라우저는 같은 출처 /bff/api만 부르고 BFF가 계약 API로 넘긴다(§7.4). */
export function createDataProvider(options: DataProviderOptions): DataProvider {
  // 호출할 때 globalThis.fetch를 읽는다. 모듈을 읽은 뒤 바뀐 fetch(시험 stub 등)도 따른다.
  const {
    declarations,
    translate,
    locale,
    fetch: send = (...args) => globalThis.fetch(...args),
  } = options;

  function declare(resource: string): ResourceDeclaration {
    const declaration = declarations.find((item) => item.name === resource);
    if (!declaration)
      throw new Error(
        `${resource}: 리소스 선언이 없다 — src/resources에 defineResource로 선언한다`,
      );
    return declaration;
  }

  async function request<T>(
    declaration: ResourceDeclaration,
    method: string,
    id?: Identifier,
    query?: URLSearchParams,
    document?: unknown,
  ): Promise<T | null> {
    const path = id === undefined ? "" : `/${encodeURIComponent(String(id))}`;
    // URLSearchParams.size가 없는 브라우저(Safari 16.4 이전 등)도 있어 문자열로 확인한다.
    const search = query ? String(query) : "";
    const response = await fetchOrHttpError(
      send,
      `/bff/api/${declaration.name}${path}${search && `?${search}`}`,
      {
        method,
        credentials: "same-origin",
        headers: { Accept: mediaType, "Content-Type": mediaType, "Accept-Language": locale() },
        ...(document === undefined ? {} : { body: JSON.stringify(document) }),
      },
      translate,
    );
    const text = response.status === 204 ? "" : await response.text();
    let body: unknown = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }
    if (!response.ok)
      throw toHttpError(response.status, body, translate, declaration, response.headers);
    return body as T | null;
  }

  /**
   * files 관계의 새 파일({ rawFile })을 먼저 올려 id로 바꾼다(D8). 실패하면 리소스 요청 전에 던진다.
   * 쓴 File을 관계 키와 함께 돌려준다. 저장 결과에 따라 persist가 기억을 지운다.
   */
  async function withUploads(declaration: ResourceDeclaration, data: Partial<RaRecord>) {
    const result = { ...data };
    const files: { key: string; file: File }[] = [];
    for (const [name, { type, many }] of Object.entries(declaration.relationships ?? {})) {
      const key = relationKey(name, many === true);
      if (type !== "files") continue;
      const value = result[key];
      if (many) {
        // shortcut: D8은 to-one만 올린다. 여러 파일 관계가 생기면 항목마다 uploadFile을 부른다.
        if (Array.isArray(value) && value.some((item) => item?.rawFile instanceof File))
          throw new Error(
            `${declaration.name}.${name}: 여러 파일 관계의 업로드는 지원하지 않는다(D8)`,
          );
        continue;
      }
      if (!(value?.rawFile instanceof File)) continue;
      const file: File = value.rawFile;
      let id = savedUploads.get(file);
      if (id === undefined) {
        id = await uploadFile(file, { fetch: send, locale, translate });
        savedUploads.set(file, id);
      }
      result[key] = id;
      files.push({ key, file });
    }
    return { data: result, files };
  }
  const forgetUploads = (files: { file: File }[]) =>
    files.forEach(({ file }) => savedUploads.delete(file));
  /**
   * 저장이 성공하면 쓴 File의 기억을 지운다. 백엔드가 files 관계의 id를 거절하면(422·404의 필드 오류)
   * 그 File만 지워 다시 저장할 때 새로 올리게 한다. 막다른 길을 피한다.
   */
  async function persist<T>(files: { key: string; file: File }[], save: () => Promise<T>) {
    try {
      const result = await save();
      forgetUploads(files);
      return result;
    } catch (error) {
      if (error instanceof HttpError && (error.status === 422 || error.status === 404)) {
        const fields = (error.body as { errors?: Record<string, unknown> } | null)?.errors;
        forgetUploads(files.filter(({ key }) => fields !== undefined && key in fields));
      }
      throw error;
    }
  }

  const getList = async (
    declaration: ResourceDeclaration,
    params: Parameters<typeof listQuery>[1],
  ): Promise<{ data: ResultRecord[]; total: number }> => {
    const page = async (query: typeof params) =>
      (await request<CollectionDocument>(
        declaration,
        "GET",
        undefined,
        listQuery(declaration, query),
      ))!;
    const { pagination } = params;
    if (!pagination || pagination.perPage <= contractMax) {
      const document = await page(params);
      return { data: document.data.map(toRecord), total: document.meta.page.total };
    }
    // 계약 page[size]는 최대 100이다. 내보내기 등 큰 perPage는 100개 페이지를 차례로 읽어 자른다.
    const offset = (pagination.page - 1) * pagination.perPage;
    const first = Math.floor(offset / contractMax) + 1;
    const last = Math.ceil((offset + pagination.perPage) / contractMax);
    const rows: JsonApiResource[] = [];
    let total = 0;
    for (let number = first; number <= last; number += 1) {
      const document = await page({
        ...params,
        pagination: { page: number, perPage: contractMax },
      });
      total = document.meta.page.total;
      rows.push(...document.data);
      if (document.data.length < contractMax) break;
    }
    const skip = offset - (first - 1) * contractMax;
    return { data: rows.slice(skip, skip + pagination.perPage).map(toRecord), total };
  };
  const getOne = async (
    declaration: ResourceDeclaration,
    id: Identifier,
  ): Promise<{ data: ResultRecord }> => ({
    data: toRecord((await request<ResourceDocument>(declaration, "GET", id))!.data),
  });

  const provider = {
    getList: async (resource, params) => getList(declare(resource), params),
    getOne: async (resource, params) => getOne(declare(resource), params.id),
    async getMany(resource, params) {
      const declaration = declare(resource);
      if (declaration.filters.id === undefined) {
        const results = await Promise.all(params.ids.map((id) => getOne(declaration, id)));
        return { data: results.map((result) => result.data) };
      }
      const chunks: Identifier[][] = [];
      for (let index = 0; index < params.ids.length; index += contractMax)
        chunks.push(params.ids.slice(index, index + contractMax));
      const results = await Promise.all(
        chunks.map((ids) =>
          getList(declaration, {
            pagination: { page: 1, perPage: ids.length },
            filter: { id: ids },
          }),
        ),
      );
      return { data: results.flatMap((result) => result.data) };
    },
    getManyReference: async (resource, params) =>
      getList(declare(resource), {
        ...params,
        filter: { ...params.filter, [params.target]: params.id },
      }),
    async create(resource, params) {
      const declaration = declare(resource);
      const { data, files } = await withUploads(declaration, params.data);
      const document = await persist(files, () =>
        request<ResourceDocument>(
          declaration,
          "POST",
          undefined,
          undefined,
          toDocument(declaration, data),
        ),
      );
      return { data: toRecord(document!.data) as ResultRecord };
    },
    async update(resource, params) {
      const declaration = declare(resource);
      const { data, files } = await withUploads(declaration, params.data);
      const document = await persist(files, () =>
        request<ResourceDocument>(
          declaration,
          "PATCH",
          params.id,
          undefined,
          toDocument(declaration, data, params.previousData, params.id),
        ),
      );
      return { data: toRecord(document!.data) as ResultRecord };
    },
    async delete(resource, params) {
      await request(declare(resource), "DELETE", params.id);
      return { data: params.previousData ?? ({ id: params.id } as ResultRecord) };
    },
    // 일괄 API가 없어 한 건씩 차례로 부르고 첫 실패에서 멈춘다(D9).
    async updateMany(resource, params) {
      const declaration = declare(resource);
      const { data, files } = await withUploads(declaration, params.data);
      await persist(files, async () => {
        for (const id of params.ids)
          await request(
            declaration,
            "PATCH",
            id,
            undefined,
            toDocument(declaration, data, undefined, id),
          );
      });
      return { data: params.ids };
    },
    async deleteMany(resource, params) {
      const declaration = declare(resource);
      for (const id of params.ids) await request(declaration, "DELETE", id);
      return { data: params.ids };
    },
  } satisfies DataProvider;
  return provider as DataProvider;
}
