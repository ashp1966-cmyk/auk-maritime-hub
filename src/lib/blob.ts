import "server-only";

// Read at request time only. The value is never logged or sent to the client.
export const uploadsConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const signatures: Record<string, number[]> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
};

// Checks that the file's first bytes match its declared type.
export async function matchesSignature(stream: ReadableStream<Uint8Array>, contentType: string) {
  const expected = signatures[contentType];
  const reader = stream.getReader();
  const head: number[] = [];
  while (expected && head.length < expected.length) {
    const { done, value } = await reader.read();
    if (done) break;
    head.push(...value.subarray(0, expected.length));
  }
  await reader.cancel();
  return Boolean(expected) && expected.every((byte, i) => head[i] === byte);
}
