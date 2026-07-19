import path from "path";
import fs from "fs";
import os from "os";

describe("storage local", () => {
  const prev = process.env.PICGEN_DATA_DIR;
  let tempDir: string | undefined;

  afterAll(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
    if (prev === undefined) delete process.env.PICGEN_DATA_DIR;
    else process.env.PICGEN_DATA_DIR = prev;
  });

  it("writes and reads under PICGEN_DATA_DIR", async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "picgen-up-"));
    process.env.PICGEN_DATA_DIR = tempDir;
    jest.resetModules();
    const { saveUploadBuffer, readUpload } = await import("@/lib/storage");
    const name = "t.png";
    await saveUploadBuffer(Buffer.from([1, 2, 3, 4]), name);
    const got = await readUpload(name);
    expect(got?.equals(Buffer.from([1, 2, 3, 4]))).toBe(true);
  });
});
