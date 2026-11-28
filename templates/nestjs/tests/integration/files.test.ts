import { expect, it } from "vitest";
import { HeadObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { adminFixture, collection } from "./admin-fixture.js";
import { fileFixture, fileDocument, mediaType, errorCode } from "./file-fixture.js";
const bytes = Buffer.from("01234567890123456789012");
it("파일 생성과 서명 PUT과 완료와 GET은 같은 23바이트를 보존한다", async () => {
  const f = await fileFixture();
  const created = await f.create();
  expect(created.status).toBe(201);
  const pending = fileDocument(created.text);
  const upload = pending.data.meta?.upload;
  if (!upload) throw new Error("업로드 정보가 없다");
  expect(
    (await fetch(upload.url, { method: "PUT", headers: upload.headers, body: bytes })).status,
  ).toBe(200);
  const completed = await f.http
    .patch(`/api/v1/files/${pending.data.id}`)
    .set("Authorization", `Bearer ${f.token}`)
    .set("Content-Type", mediaType)
    .send({ data: { type: "files", id: pending.data.id, attributes: { status: "ready" } } });
  expect(completed.status).toBe(200);
  expect(fileDocument(completed.text).data.attributes.status).toBe("ready");
  const read = await f.http
    .get(`/api/v1/files/${pending.data.id}`)
    .set("Authorization", `Bearer ${f.token}`);
  expect(read.status).toBe(200);
  const ready = fileDocument(read.text);
  expect(ready.data.attributes).toEqual(fileDocument(completed.text).data.attributes);
  const download = await fetch(ready.data.meta?.downloadUrl ?? "");
  expect(download.status).toBe(200);
  expect(Buffer.from(await download.arrayBuffer())).toEqual(bytes);
  expect((await f.http.get(`/api/v1/files/${pending.data.id}`)).status).toBe(404);
  const other = await f.unit.run((tx) =>
    tx.user.create({ data: { email: "other-files@example.com", name: "다른 회원" } }),
  );
  const { signAccessToken } = await import("../../src/core/security/jwt.js");
  const otherSession = await f.unit.run((tx) =>
    tx.session.create({
      data: {
        userId: other.id,
        authenticatedAt: new Date(),
        lastUsedAt: new Date(),
        expiresAt: new Date(Date.now() + 3_600_000),
      },
    }),
  );
  const otherToken = await signAccessToken(
    { userId: other.id, sessionId: otherSession.id },
    f.settings.JWT_SECRET,
  );
  expect(
    (
      await f.http
        .get(`/api/v1/files/${pending.data.id}`)
        .set("Authorization", `Bearer ${otherToken}`)
    ).status,
  ).toBe(404);
  expect(
    (
      await f.http
        .delete(`/api/v1/files/${pending.data.id}`)
        .set("Authorization", `Bearer ${f.token}`)
    ).status,
  ).toBe(204);
  expect(
    (await f.http.get(`/api/v1/files/${pending.data.id}`).set("Authorization", `Bearer ${f.token}`))
      .status,
  ).toBe(404);
  const key = [...f.keys][0];
  await expect(
    f.clients.internal.send(new HeadObjectCommand({ Bucket: f.settings.S3_BUCKET, Key: key })),
  ).rejects.toMatchObject({ $metadata: { httpStatusCode: 404 } });
});
it.each([
  {
    name: "크기",
    headers: { "Content-Type": "image/png" },
    body: Buffer.from("012345678901234567890123"),
  },
  { name: "타입", headers: { "Content-Type": "text/plain" }, body: bytes },
])("선언과 다른 $name PUT은 서명이 거절되어 객체가 없다", async ({ headers, body }) => {
  const f = await fileFixture();
  const response = await f.create();
  expect(response.status).toBe(201);
  const pending = fileDocument(response.text);
  const upload = pending.data.meta?.upload;
  if (!upload) throw new Error("업로드 정보가 없다");
  const rejected = await fetch(upload.url, { method: "PUT", headers, body });
  expect(rejected.status).toBe(403);
  expect(await rejected.text()).toContain("SignatureDoesNotMatch");
  const key = [...f.keys][0];
  await expect(
    f.clients.internal.send(new HeadObjectCommand({ Bucket: f.settings.S3_BUCKET, Key: key })),
  ).rejects.toMatchObject({ $metadata: { httpStatusCode: 404 } });
  const completed = await f.http
    .patch(`/api/v1/files/${pending.data.id}`)
    .set("Authorization", `Bearer ${f.token}`)
    .set("Content-Type", mediaType)
    .send({ data: { type: "files", id: pending.data.id, attributes: { status: "ready" } } });
  expect(completed.status).toBe(422);
  expect(errorCode(completed.text)).toBe("file.upload_incomplete");
});

async function listFixture() {
  const f = await adminFixture();
  const member = await f.addUser("member");
  const marker = randomUUID().slice(0, 10);
  const add = (
    name: string,
    data: { size: bigint; status: "pending" | "ready"; detached?: true },
  ) =>
    f.unit.run((tx) =>
      tx.file.create({
        data: {
          ownerId: member.user.id,
          key: `${member.user.id}/${randomUUID()}`,
          filename: `${marker}-${name}.png`,
          contentType: "image/png",
          size: data.size,
          status: data.status,
          ...(data.detached ? { detachedAt: new Date() } : {}),
        },
      }),
    );
  const list = async (query: string) => {
    const r = await f.get(`files?filter[q]=${marker.toUpperCase()}&${query}`);
    expect(r.status).toBe(200);
    return collection(r.text);
  };
  return { ...f, member, marker, add, list };
}
it("lists files only with files:read", async () => {
  const f = await listFixture();
  expect((await f.http.get("/api/v1/files")).status).toBe(401);
  expect((await f.get("files", f.member.session.attributes.accessToken)).status).toBe(403);
  expect((await f.get("files")).status).toBe(200);
});
it("filters and sorts files", async () => {
  const f = await listFixture();
  const big = await f.add("b", { size: 5n, status: "ready" });
  const small = await f.add("a", { size: 1n, status: "ready" });
  const pending = await f.add("c", { size: 3n, status: "pending" });
  const ids = async (query: string) => (await f.list(query)).data.map((r) => r.id);
  expect(await ids("sort=filename")).toEqual([small.id, big.id, pending.id]);
  expect(await ids("sort=-size")).toEqual([big.id, pending.id, small.id]);
  expect(await ids("filter[status]=pending")).toEqual([pending.id]);
  expect((await ids(`filter[owner]=${f.member.user.id}`)).sort()).toEqual(
    [small.id, big.id, pending.id].sort(),
  );
  expect(await ids(`filter[id]=${big.id},${randomUUID()}`)).toEqual([big.id]);
  const bad = await f.get("files?filter[id]=x");
  expect([bad.status, errorCode(bad.text)]).toEqual([400, "jsonapi.invalid_query"]);
  expect(
    (JSON.parse(bad.text) as { errors: { source: unknown; detail: string }[] }).errors[0],
  ).toMatchObject({
    source: { parameter: "filter[id]" },
    detail: "Input should be a comma-separated list of 1 to 100 ids",
  });
  expect((await f.list("fields[files]=filename")).data[0]?.attributes).toHaveProperty("filename");
});
it("excludes detached files from the list", async () => {
  const f = await listFixture();
  const kept = await f.add("keep", { size: 1n, status: "ready" });
  await f.add("gone", { size: 1n, status: "ready", detached: true });
  expect((await f.list("")).data.map((r) => r.id)).toEqual([kept.id]);
});
it("files:read does not read others' detached files", async () => {
  const f = await listFixture();
  const gone = await f.add("gone", { size: 1n, status: "ready", detached: true });
  expect((await f.get(`files/${gone.id}`)).status).toBe(404);
});
it("ready rows carry downloadUrl", async () => {
  const f = await listFixture();
  const ready = await f.add("r", { size: 1n, status: "ready" });
  const pending = await f.add("p", { size: 1n, status: "pending" });
  const body = JSON.parse((await f.get(`files?filter[q]=${f.marker}`)).text) as {
    data: { id: string; meta?: { downloadUrl?: string; downloadUrlExpiresAt?: string } }[];
  };
  const rows = new Map(body.data.map((r) => [r.id, r]));
  expect(rows.get(ready.id)?.meta?.downloadUrl).toBeTruthy();
  expect(rows.get(ready.id)?.meta?.downloadUrlExpiresAt).toBeTruthy();
  expect(rows.has(pending.id)).toBe(true);
  expect(rows.get(pending.id)?.meta).toBeUndefined();
});
it("files:read reads but cannot change others' files", async () => {
  const f = await listFixture();
  const file = await f.add("x", { size: 1n, status: "ready" });
  const got = await f.get(`files/${file.id}`);
  expect(got.status).toBe(200);
  expect(
    (JSON.parse(got.text) as { data: { meta: { downloadUrl?: string } } }).data.meta.downloadUrl,
  ).toBeTruthy();
  const auth = `Bearer ${f.token}`;
  const patch = await f.http
    .patch(`/api/v1/files/${file.id}`)
    .set("Authorization", auth)
    .set("Content-Type", mediaType)
    .send({ data: { type: "files", id: file.id, attributes: { status: "ready" } } });
  expect([patch.status, errorCode(patch.text)]).toEqual([403, "permission.denied"]);
  const del = await f.http.delete(`/api/v1/files/${file.id}`).set("Authorization", auth);
  expect([del.status, errorCode(del.text)]).toEqual([403, "permission.denied"]);
});
