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

/** 类目英文名的中文对照；无可靠映射时如实标待核对，不臆造译名 */
export function ebayCategoryChinese(name: string): string {
  const key = normalize(name)
  if (!key) return ''
  return categoryChinese[key] || '中文待核对'
}

/** 类目路径逐级中文对照，分隔符与英文路径保持一致 */
export function ebayCategoryPathChinese(path: string): string {
  return path.split('>').map(segment => ebayCategoryChinese(segment)).join(' > ')
}
