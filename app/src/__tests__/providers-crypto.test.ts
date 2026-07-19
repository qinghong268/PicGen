describe("provider crypto", () => {
  it("encrypts and decrypts api keys", async () => {
    const { encryptSecret, decryptSecret } = await import("@/lib/providers/crypto");
    const enc = encryptSecret("sk-test-key-123", "unit-test-secret");
    expect(enc).not.toContain("sk-test-key-123");
    expect(decryptSecret(enc, "unit-test-secret")).toBe("sk-test-key-123");
  });
});
