import path from "path";
import fs from "fs";
import os from "os";

describe("paths", () => {
  const prev = process.env.PICGEN_DATA_DIR;
  afterEach(() => {
    if (prev === undefined) delete process.env.PICGEN_DATA_DIR;
    else process.env.PICGEN_DATA_DIR = prev;
  });

  it("uses PICGEN_DATA_DIR when set", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "picgen-data-"));
    process.env.PICGEN_DATA_DIR = dir;
    jest.resetModules();
    const { getDataDir, getUploadsDir } = await import("@/lib/paths");
    expect(getDataDir()).toBe(dir);
    expect(getUploadsDir()).toBe(path.join(dir, "uploads"));
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
