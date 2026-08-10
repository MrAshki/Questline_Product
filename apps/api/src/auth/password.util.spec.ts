import { hashPassword, verifyPassword } from "./password.util";

describe("password.util", () => {
  describe("hashPassword", () => {
    it("produces a scrypt-tagged hash distinct from the raw password", async () => {
      const hash = await hashPassword("correct horse battery staple");

      expect(hash.startsWith("scrypt:")).toBe(true);
      expect(hash).not.toContain("correct horse battery staple");
    });

    it("salts each hash independently, so the same password never hashes the same way twice", async () => {
      const [first, second] = await Promise.all([
        hashPassword("correct horse battery staple"),
        hashPassword("correct horse battery staple"),
      ]);

      expect(first).not.toBe(second);
    });
  });

  describe("verifyPassword", () => {
    it("accepts the correct password against its own hash", async () => {
      const hash = await hashPassword("correct horse battery staple");

      await expect(verifyPassword("correct horse battery staple", hash)).resolves.toBe(true);
    });

    it("rejects an incorrect password", async () => {
      const hash = await hashPassword("correct horse battery staple");

      await expect(verifyPassword("wrong password", hash)).resolves.toBe(false);
    });

    it("rejects a hash in an unrecognised format instead of throwing", async () => {
      await expect(verifyPassword("anything", "not-a-real-hash")).resolves.toBe(false);
    });

    it("rejects a hash tagged with an algorithm other than scrypt", async () => {
      await expect(verifyPassword("anything", "md5:salt:deadbeef")).resolves.toBe(false);
    });
  });
});
