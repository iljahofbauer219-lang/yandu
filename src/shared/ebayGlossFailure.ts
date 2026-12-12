/**
 * 市场词释义失败原因中文化：
 * 主进程与渲染层共用同一套映射，界面只显示完整中文，不暴露英文技术串；
 * 确定性失败（内容超长）必须给可执行的原因，不得写成「稍后重试」这类无效建议。
 */
const GLOSS_FAILURE_KEY='翻译服务尚未配置百炼 API Key：请到「AI总部 → 大模型API Key」保存后重试，保存后立即生效，无需重启应用。'
const GLOSS_FAILURE_QUOTA='翻译服务额度不足：百炼账户余额或模型额度已用尽，请到「AI总部 → 大模型API Key」检查额度后重试。'
const GLOSS_FAILURE_RATE='翻译服务请求过于频繁：百炼正在限流，请稍后重试。'
const GLOSS_FAILURE_NETWORK='翻译服务连接失败：本机未能连接百炼翻译接口，请检查网络连接后重试。'
const GLOSS_FAILURE_TOO_LONG='翻译内容过长：本次要翻译的文本超过百炼单次 8192 字符上限，请缩短核心商品词后重新获取释义。'
const GLOSS_FAILURE_UNKNOWN='翻译服务暂时不可用：请稍后重试；若持续失败请到「AI总部 → 大模型API Key」检查百炼 Key 与额度。'
export const EBAY_GLOSS_FAILURE_UNKNOWN=GLOSS_FAILURE_UNKNOWN

export function describeEbayGlossFailure(error:unknown):string{
  const raw=(error instanceof Error?error.message:String(error||'')).replace(/^Error invoking remote method '[^']+':\s*(Error:\s*)?/,'').trim()
  if(!raw)return GLOSS_FAILURE_UNKNOWN
  if(/BAILIAN_KEY_MISSING|未配置百炼 API Key/.test(raw))return GLOSS_FAILURE_KEY
  if(/额度不足|quota|billing|balance/i.test(raw))return GLOSS_FAILURE_QUOTA
  if(/限流|过于频繁|rate limit|too many requests|429/i.test(raw))return GLOSS_FAILURE_RATE
  if(/fetch failed|ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|timeout|网络|network/i.test(raw))return GLOSS_FAILURE_NETWORK
  if(/Range of input length|input length|too long|8192/i.test(raw))return GLOSS_FAILURE_TOO_LONG
  if(/[\u4e00-\u9fff]/.test(raw)){
    const text=raw.replace(/网页翻译失败/g,'翻译服务失败').trim()
    return /[。！？.!?]$/.test(text)?text:`${text}。`
  }
  return GLOSS_FAILURE_UNKNOWN
}
