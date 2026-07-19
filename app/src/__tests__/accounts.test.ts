describe("account limits", () => {
  it("assertCanCreateAccount throws when at cap", async () => {
    const { assertCanCreateAccount } = await import("@/lib/accounts");
    expect(() =>
      assertCanCreateAccount({ userCount: 1, maxUsers: 1, planName: "Free", canCreate: false })
    ).toThrow(/上限/);
    expect(() =>
      assertCanCreateAccount({ userCount: 2, maxUsers: 5, planName: "Pro", canCreate: true })
    ).not.toThrow();
  });
});
