const categoryChinese: Record<string, string> = {
  'ebay motors': 'eBay 汽车摩托',
  'parts & accessories': '零件与配件',
  'car & truck parts & accessories': '汽车与卡车零件配件',
  'exterior parts & accessories': '外饰零件与配件',
  'doors, trunk lids & hatches': '车门、行李箱盖与舱口',
  'liftgates': '升降尾门',
  'towing parts & accessories': '牵引零件与配件',
  'trailer hitches': '拖车挂钩',
  'automobile parts': '汽车零件',
  'automotive component kit': '汽车组件套件',
  'car maintenance and repair': '汽车保养与维修',
  'seasonal product': '季节性产品',
  'household items': '家居用品',
  'other tools': '其他工具',
  'camp equipment': '露营装备',
}

const normalize = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ')

/** 类目英文名的中文对照；无可靠映射时返回空串，界面据此不显示中文行，不臆造译名也不留占位词 */
export function ebayCategoryChinese(name: string): string {
  const key = normalize(name)
  if (!key) return ''
  return categoryChinese[key] || ''
}

/** 类目路径逐级中文对照；任一段无可靠映射时整条返回空串，界面不显示中文路径行（英文路径已原样显示） */
export function ebayCategoryPathChinese(path: string): string {
  const segments = path.split('>').map(segment => ebayCategoryChinese(segment))
  if (segments.some(segment => !segment)) return ''
  return segments.join(' > ')
}
