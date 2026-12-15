// Categories can be renamed or added by the directory owner.
export type SiteCategory = string;

export type AccessStatus = "国内可用" | "需要代理" | "部分可用" | "仅本人登录";

export type Region = "国内" | "国外";

export type Site = {
  id: string;
  name: string;
  url: string;
  category: SiteCategory;
  group: string;
  tags: string[];
  region: Region;
  access: AccessStatus;
  description: string;
  reason?: string;
  featured?: boolean;
  niche?: boolean;
  studentFit: string;
};

export type Submission = {
  name: string;
  url: string;
  reason: string;
  tags?: string[];
};
