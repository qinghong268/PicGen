describe("getSizeLabel", () => {
  it("maps seed sizes to Chinese scene labels", async () => {
    const { getSizeLabel } = await import("@/lib/template-ui");
    expect(getSizeLabel("960x1280")).toBe("小红书竖版");
    expect(getSizeLabel("1024x1024")).toBe("方图");
    expect(getSizeLabel("1280x544")).toBe("公众号头条");
  });

  it("falls back for unknown sizes", async () => {
    const { getSizeLabel } = await import("@/lib/template-ui");
    expect(getSizeLabel("800x600")).toBe("800×600");
    expect(getSizeLabel("")).toBe("自定义尺寸");
  });
});

describe("getSceneTag", () => {
  it("returns platform scene tag from size", async () => {
    const { getSceneTag } = await import("@/lib/template-ui");
    expect(getSceneTag("960x1280")).toBe("小红书");
    expect(getSceneTag("1024x1024")).toBe("方图封面");
    expect(getSceneTag("1280x544")).toBe("公众号");
  });
});

describe("getMoodPalette", () => {
  it("maps template names to distinct mood accents", async () => {
    const { getMoodPalette } = await import("@/lib/template-ui");
    expect(getMoodPalette("小红书清新生活").accent).toMatch(/^#/);
    expect(getMoodPalette("公众号科技专业").accent).not.toBe(
      getMoodPalette("美食暖色探店").accent
    );
    expect(getMoodPalette("极简品牌杂志").accent).toBeTruthy();
    expect(getMoodPalette("夏日活力旅行").accent).toBeTruthy();
    expect(getMoodPalette("知识效率卡片").accent).toBeTruthy();
  });

  it("returns a stable default for unknown names", async () => {
    const { getMoodPalette } = await import("@/lib/template-ui");
    const a = getMoodPalette("未知风格");
    const b = getMoodPalette("未知风格");
    expect(a).toEqual(b);
    expect(a.accent).toMatch(/^#/);
    expect(a.soft).toMatch(/^#/);
  });
});
