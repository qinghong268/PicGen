/** Template card helpers: size labels, scene tags, mood palettes */

export interface MoodPalette {
  /** Strong accent for bar / selected ring */
  accent: string;
  /** Soft wash behind card */
  soft: string;
  /** Text on soft areas */
  ink: string;
}

const SIZE_LABELS: Record<string, string> = {
  "960x1280": "小红书竖版",
  "1024x1024": "方图",
  "1280x544": "公众号头条",
};

const SCENE_TAGS: Record<string, string> = {
  "960x1280": "小红书",
  "1024x1024": "方图封面",
  "1280x544": "公众号",
};

const MOOD_BY_KEYWORD: { match: RegExp; palette: MoodPalette }[] = [
  {
    match: /清新|生活|美妆|穿搭/,
    palette: { accent: "#2F6B5A", soft: "#E4F0EB", ink: "#1A3D34" },
  },
  {
    match: /科技|专业|商业/,
    palette: { accent: "#1E4D7B", soft: "#E3EEF7", ink: "#0F2A45" },
  },
  {
    match: /美食|暖色|探店/,
    palette: { accent: "#C45C26", soft: "#F8E8DC", ink: "#5C2A12" },
  },
  {
    match: /极简|品牌|杂志/,
    palette: { accent: "#3D3A36", soft: "#EDEAE4", ink: "#1C1A17" },
  },
  {
    match: /夏日|活力|旅行|运动/,
    palette: { accent: "#1A7A8C", soft: "#D9F1F5", ink: "#0B3F48" },
  },
  {
    match: /知识|效率|职场|干货/,
    palette: { accent: "#3B5BDB", soft: "#E4E9FB", ink: "#1B2A6B" },
  },
];

const DEFAULT_MOOD: MoodPalette = {
  accent: "#0D9488",
  soft: "#E6F5F3",
  ink: "#134E4A",
};

/** Chinese scene label for seed sizes (960x1280 / 1024x1024 / 1280x544). */
export function getSizeLabel(size: string): string {
  if (!size) return "自定义尺寸";
  if (SIZE_LABELS[size]) return SIZE_LABELS[size];
  return size.replace("x", "×");
}

/** Short platform/scene chip on template cards. */
export function getSceneTag(size: string): string {
  return SCENE_TAGS[size] || "封面";
}

/** Mood colors derived from template name keywords. */
export function getMoodPalette(name: string): MoodPalette {
  for (const entry of MOOD_BY_KEYWORD) {
    if (entry.match.test(name)) return entry.palette;
  }
  return DEFAULT_MOOD;
}
