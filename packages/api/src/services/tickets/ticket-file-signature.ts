const signatures: Readonly<Record<string, readonly number[]>> = Object.freeze({
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d],
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
});

export async function hasTicketFileSignature(file: File) {
  const signature = Object.hasOwn(signatures, file.type)
    ? signatures[file.type]
    : undefined;
  if (!signature) return false;
  const prefix = new Uint8Array(
    await file.slice(0, signature.length).arrayBuffer(),
  );
  return signature.every((byte, index) => prefix[index] === byte);
}
