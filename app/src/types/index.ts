export type UserSession = {
  id: string;
  email: string;
  name?: string;
  role: "USER" | "ADMIN";
  dailyQuota: number;
};

export type TemplateData = {
  id: string;
  name: string;
  description: string;
  category: string;
  size: string;
  promptBase: string;
  sortOrder: number;
};

export type RecordData = {
  id: string;
  originalPrompt: string;
  enhancedPrompt?: string;
  imageUrl?: string;
  imageSize?: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  templateName?: string;
  seed?: number;
  costCredits: number;
  createdAt: string;
};

export type QuotaData = {
  dailyQuota: number;
  used: number;
  remaining: number;
};

export type GenerateRequest = {
  templateId?: string;
  prompt: string;
  size?: string;
};

export type GenerateResponse = {
  recordId: string;
  status: string;
};
