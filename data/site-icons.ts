// Positions in the bundled site-icons.webp atlas (left to right, top to bottom).
// Source references are for maintenance only. No icon is fetched from a third-party site at runtime.
export const siteIconColumns = 8;
export const siteIconRows = 6;
export const siteIconPositions: Partial<Record<string, number>> = {
  "google-antigravity": 0, // https://www.gstatic.com/antigravity/logos/favicon.png
  "nodeloc": 1, // https://www.nodeloc.com/static/favicon.svg?v=e5c5ab9fd3
  "prompts-chat": 2, // https://prompts.chat/favicon/favicon.ico
  "desktop-commander": 3, // https://raw.githubusercontent.com/desktop-commander/remote-desktop-commander/main/assets/logo.png
  "us-address-generator": 4, // https://static11.meiguodizhi.com/favicon.ico
  "freepi-bots": 5, // https://bots.freepi.ai/favicon.ico
  "muse-ai": 6, // https://muse.ai/favicon.ico
  "chatgpt": 7, // https://openai.com/favicon.ico
  "kimi": 8, // https://www.kimi.com/favicon.ico
  "deepseek": 9, // https://simpleicons.org/?q=deepseek
  "claude": 10, // https://claude.ai/favicon.ico
  "coursera": 11, // https://d3njjcbhbojbot.cloudfront.net/web/images/favicons/favicon-v2-96x96.png
  "icourse": 12, // https://edu-image.nosdn.127.net/32a8dd2a-b9aa-4ec9-abd5-66cd8751befb.png?imageView&quality=100
  "bilibili-study": 13, // https://www.bilibili.com/favicon.ico
  "yuque": 14, // https://mdn.alipayobjects.com/huamei_0prmtq/afts/img/A*vMxOQIh4KBMAAAAAAAAAAAAADvuFAQ/original
  "notion": 15, // https://www.notion.com/front-static/logo-ios.png
  "github": 16, // https://github.githubassets.com/favicons/favicon.png
  "gitee": 17, // https://gitee.com/favicon.ico
  "stackoverflow": 18, // https://stackoverflow.com/Content/Sites/stackoverflow/Img/favicon.ico?v=562fb39d93c8
  "regex101": 19, // https://regex101.com/static/assets/icons/favicon-196.png
  "runnoob": 20, // https://www.jyshare.com/favicon.ico
  "ilovepdf": 21, // https://www.ilovepdf.com/img/favicons-pdf/favicon-32x32.png
  "claude-ip-check": 22, // https://ip.net.coffee/favicon.svg?v=8
  "ping0": 23, // https://ping0.cc/favico.ico?v=2700819030
  "pingip": 24, // https://pingip.cn/favicon-16x16.png
  "snapdrop": 25, // https://snapdrop.net/images/android-chrome-192x192.png
  "temp-mail": 26, // https://temp-mail.org/images/tm_mobile_icon.webp
  "excalidraw": 27, // https://excalidraw.com/favicon-32x32.png
  "iconfont": 28, // https://img.alicdn.com/imgextra/i4/O1CN01Z5paLz1O0zuCC7osS_!!6000000001644-55-tps-83-82.svg
  "unsplash": 29, // https://unsplash.com/favicon.ico
  "zhihu": 30, // https://static.zhihu.com/heifetz/favicon.ico
  "today-hot": 31, // https://tophub.today/favicon.ico
  "gemini": 32, // https://www.gstatic.com/lamda/images/gemini_sparkle_4g_512_lt_f94943af3be039176192d.png
  "grok": 33, // https://grok.com/images/favicon.ico
  "qianwen": 34, // https://simpleicons.org/?q=qwen
  "youtube": 35, // https://www.youtube.com/s/desktop/12d6b690/img/favicon_48x48.png
  "douyin": 36, // https://lf1-cdn-tos.bytegoofy.com/goofy/ies/douyin_web/public/favicon.ico
  "tencent-video": 37, // https://v.qq.com/favicon.ico
  "cloudflare": 38, // https://www.cloudflare.com/favicon.ico
  "hugging-face": 39, // https://huggingface.co/favicon.ico
  "grizzly-sms": 40, // https://grizzlysms.com/favicon-32x32.png
  "gmail": 41, // https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico
  "qq-mail": 42, // https://mail.qq.com/favicon.ico
  "leetcode-cn": 43, // https://leetcode.cn/favicon.ico
  "chaoxing": 44, // https://i.chaoxing.com/favicon.ico
};

// A separate strip retains the interior artwork while clearing opaque white backing.
export const transparentSiteIconIds = ["freepi-bots", "chatgpt", "notion", "temp-mail", "excalidraw"];
