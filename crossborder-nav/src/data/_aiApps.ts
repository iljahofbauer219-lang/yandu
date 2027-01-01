export type AiCat = 'official' | 'download' | 'devtool' | 'product'

export const AI_CATS: { key: AiCat | 'all'; name: string }[] = [
  { key: 'all', name: '全部' },
  { key: 'official', name: 'AI官网' },
  { key: 'download', name: 'AI下载' },
  { key: 'devtool', name: 'AI开发工具' },
  { key: 'product', name: 'AI成品应用' },
]

export interface AiApp {
  id: string
  name: string
  url: string
  desc: string
  cat: AiCat
  logo: string
}

export const AI_APPS: AiApp[] = [
  // ===== AI官网：打开即用的对话助手 =====
  { id: 'grok', name: 'Grok', url: 'https://grok.com/', desc: 'xAI 出品的对话助手，实时接入 X 平台热点资讯', cat: 'official', logo: './logos/fbe9e16546571200.png' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', desc: 'OpenAI 旗舰对话助手，写作、编程、分析全能', cat: 'official', logo: './logos/a69cc62a440579b9.png' },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai/', desc: 'Anthropic 出品，长文写作与代码推理见长', cat: 'official', logo: './logos/df72f57f9b2e029a.png' },
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/', desc: 'Google 多模态助手，深度联动谷歌全家桶', cat: 'official', logo: './logos/826dc0b2e3ec476a.png' },
  { id: 'copilot', name: 'Microsoft Copilot', url: 'https://copilot.microsoft.com/', desc: '微软 AI 助手，免费用 GPT 模型并支持生图', cat: 'official', logo: './logos/f6cebc85e02205ce.png' },
  { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/', desc: 'AI 搜索引擎，答案附带来源引用可溯源', cat: 'official', logo: './logos/20e32dbed5443f97.png' },
  { id: 'deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com/', desc: '深度求索出品，推理与编程能力比肩一线', cat: 'official', logo: './logos/18b03e6b7a0d37bd.png' },
  { id: 'doubao', name: '豆包', url: 'https://www.doubao.com/', desc: '字节跳动 AI 助手，语音通话与创作样样行', cat: 'official', logo: './logos/e7111226c21e29d7.png' },
  { id: 'kimi', name: 'Kimi', url: 'https://www.kimi.com/', desc: '月之暗面出品，超长上下文读文档利器', cat: 'official', logo: './logos/d61ca47465431bec.png' },
  { id: 'qianwen', name: '千问', url: 'https://www.qianwen.com/', desc: '阿里通义千问官方助手，办公创作全能', cat: 'official', logo: './logos/6cd7cb0772fc21fe.png' },
  { id: 'yuanbao', name: '腾讯元宝', url: 'https://yuanbao.tencent.com/', desc: '腾讯混元助手，独家接入微信公众号内容', cat: 'official', logo: './logos/aa1e3948e34b38ad.png' },
  { id: 'wenxiaoyan', name: '文小言', url: 'https://www.wenxiaoyan.com/', desc: '百度文心大模型官方助手，中文创作好帮手', cat: 'official', logo: './logos/8e40dabbdf8b4e14.png' },
  // ===== AI下载：官方客户端下载入口 =====
  { id: 'grok-download', name: '下载Grok', url: 'https://grok.com/product/download', desc: 'Grok 官方客户端，iOS 与安卓应用直达', cat: 'download', logo: './logos/f8f7f84c3db0e22b.png' },
  { id: 'chatgpt-download', name: '下载ChatGPT', url: 'https://chatgpt.com/download/', desc: 'ChatGPT 桌面与移动端官方下载页', cat: 'download', logo: './logos/a69cc62a440579b9.png' },
  { id: 'claude-download', name: '下载Claude', url: 'https://claude.com/download', desc: 'Claude 桌面客户端官方下载，支持 Win/Mac', cat: 'download', logo: './logos/df72f57f9b2e029a.png' },
  { id: 'gemini-download', name: '下载Gemini', url: 'https://play.google.com/store/apps/details?id=com.google.android.apps.bard', desc: 'Gemini 安卓官方应用，Google Play 直达', cat: 'download', logo: './logos/826dc0b2e3ec476a.png' },
  { id: 'copilot-download', name: '下载Copilot', url: 'https://www.microsoft.com/en-us/microsoft-copilot/for-individuals', desc: '微软 Copilot 个人版应用官方获取入口', cat: 'download', logo: './logos/f6cebc85e02205ce.png' },
  { id: 'deepseek-download', name: '下载DeepSeek', url: 'https://download.deepseek.com/', desc: 'DeepSeek 官方 App 下载页，扫码即装', cat: 'download', logo: './logos/18b03e6b7a0d37bd.png' },
  { id: 'doubao-download', name: '下载豆包', url: 'https://www.doubao.com/download/', desc: '豆包桌面与手机客户端官方下载页', cat: 'download', logo: './logos/e7111226c21e29d7.png' },
  { id: 'kimi-download', name: '下载Kimi', url: 'https://www.kimi.com/products/download', desc: 'Kimi 官方客户端下载，手机桌面全覆盖', cat: 'download', logo: './logos/d61ca47465431bec.png' },
  { id: 'qianwen-download', name: '下载千问', url: 'https://www.qianwen.com/download', desc: '千问 App 官方下载页，随时随地问 AI', cat: 'download', logo: './logos/6cd7cb0772fc21fe.png' },
  { id: 'yuanbao-download', name: '下载元宝', url: 'https://yuanbao.tencent.com/download', desc: '腾讯元宝客户端官方下载，桌面移动双端', cat: 'download', logo: './logos/aa1e3948e34b38ad.png' },
  { id: 'ollama-download', name: '下载Ollama', url: 'https://ollama.com/download', desc: '本地跑大模型神器，一行命令装开源模型', cat: 'download', logo: './logos/77abb16bc54258a1.png' },
  { id: 'lmstudio-download', name: '下载LM Studio', url: 'https://lmstudio.ai/download', desc: '图形界面本地大模型工具，离线私密运行', cat: 'download', logo: './logos/811224214b931240.png' },
  // ===== AI开发工具：编程与建站 =====
  { id: 'github', name: 'GitHub', url: 'https://github.com/', desc: '全球最大代码托管平台，AI 开发生态大本营', cat: 'devtool', logo: './logos/5a070184ca18d0f4.png' },
  { id: 'github-copilot', name: 'GitHub Copilot', url: 'https://github.com/features/copilot', desc: 'GitHub 官方 AI 编程搭档，补全对话代办', cat: 'devtool', logo: './logos/3f232ca3eefa3a36.png' },
  { id: 'cursor', name: 'Cursor', url: 'https://cursor.com/', desc: 'AI 原生代码编辑器，对话式改整个项目', cat: 'devtool', logo: './logos/435ae9ab7f9726f3.png' },
  { id: 'huggingface', name: 'Hugging Face', url: 'https://huggingface.co/', desc: '开源模型社区，海量模型数据集在线试玩', cat: 'devtool', logo: './logos/b37d7eec27672fb1.png' },
  { id: 'replit', name: 'Replit', url: 'https://replit.com/', desc: '浏览器里写代码，AI Agent 帮你从零建应用', cat: 'devtool', logo: './logos/24a3e831ecc70244.png' },
  { id: 'v0', name: 'v0', url: 'https://v0.app/', desc: 'Vercel 出品，一句话生成前端界面与全栈应用', cat: 'devtool', logo: './logos/40492e767dc863c8.png' },
  { id: 'windsurf', name: 'Windsurf', url: 'https://windsurf.com/', desc: 'AI 智能体编辑器，自动理解并改写代码库', cat: 'devtool', logo: './logos/149bb8c8eae69768.png' },
  { id: 'bolt', name: 'Bolt', url: 'https://bolt.new/', desc: 'StackBlitz 出品，对话生成并部署全栈网站', cat: 'devtool', logo: './logos/0d17496bfe00052b.png' },
  { id: 'lovable', name: 'Lovable', url: 'https://lovable.dev/', desc: '零代码 AI 建站，描述想法即可生成应用', cat: 'devtool', logo: './logos/d90d4f6c21acbfbf.png' },
  { id: 'lingma', name: '通义灵码', url: 'https://lingma.aliyun.com/', desc: '阿里云 AI 编程助手，IDE 插件免费用', cat: 'devtool', logo: './logos/b39ee24adc87ddec.png' },
  { id: 'comate', name: '百度Comate', url: 'https://comate.baidu.com/', desc: '百度文心快码，中文语境 AI 编程好搭档', cat: 'devtool', logo: './logos/c2e7cfda0194beb1.ico' },
  { id: 'trae', name: 'Trae', url: 'https://www.trae.cn/', desc: '字节跳动 AI IDE，国内版免费用一线模型', cat: 'devtool', logo: './logos/1fa115892afca458.png' },
  // ===== AI成品应用：开箱即用的创作工具 =====
  { id: 'midjourney', name: 'Midjourney', url: 'https://www.midjourney.com/', desc: '顶级 AI 绘画工具，艺术质感出图天花板', cat: 'product', logo: './logos/6f2485132644be50.png' },
  { id: 'capcut', name: '剪映', url: 'https://www.capcut.cn/', desc: '字节旗下剪辑神器，AI 字幕成片一键搞定', cat: 'product', logo: './logos/2d62ab30512c8a2d.png' },
  { id: 'notion-ai', name: 'Notion AI', url: 'https://www.notion.com/product/ai', desc: 'Notion 内置 AI，笔记文档自动写作总结', cat: 'product', logo: './logos/51038c1d291490b5.png' },
  { id: 'metaso', name: '秘塔AI搜索', url: 'https://metaso.cn/', desc: '无广告 AI 搜索，结构化答案直达要点', cat: 'product', logo: './logos/11752a66d7a68f8d.png' },
  { id: 'canva', name: 'Canva', url: 'https://www.canva.com/', desc: '在线设计平台，AI 生图排版做海报又快又好', cat: 'product', logo: './logos/ff92551d80f6a2b9.ico' },
  { id: 'runway', name: 'Runway', url: 'https://runway.com/', desc: '好莱坞级 AI 视频生成，Gen 系列模型标杆', cat: 'product', logo: './logos/a992106f30ca0287.png' },
  { id: 'suno', name: 'Suno', url: 'https://suno.com/', desc: 'AI 音乐创作，一句歌词生成完整歌曲', cat: 'product', logo: './logos/1bd9ef92ade737c4.png' },
  { id: 'elevenlabs', name: 'ElevenLabs', url: 'https://elevenlabs.io/', desc: '顶级 AI 配音，多语种拟真人声以假乱真', cat: 'product', logo: './logos/95e8ae87f2025ec4.png' },
  { id: 'jimeng', name: '即梦AI', url: 'https://jimeng.jianying.com/', desc: '字节旗下 AI 生图生视频，中文提示词友好', cat: 'product', logo: './logos/1ffe874b35e69cfb.png' },
  { id: 'kling', name: '可灵AI', url: 'https://klingai.com/', desc: '快手 AI 视频生成，物理质感运镜出色', cat: 'product', logo: './logos/45e7ea70350ad870.png' },
  { id: 'hailuo', name: '海螺AI', url: 'https://hailuoai.com/', desc: 'MiniMax 出品，视频生成与语音对话兼备', cat: 'product', logo: './logos/2008107449f90eb5.png' },
  { id: 'gamma', name: 'Gamma', url: 'https://gamma.app/', desc: 'AI 生成演示文稿，输入大纲秒出精美 PPT', cat: 'product', logo: './logos/8705828847bd87fa.png' },
]