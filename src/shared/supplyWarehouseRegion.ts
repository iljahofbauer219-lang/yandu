export function supplyRegionOptions(current?: string | null): string[] {
  const value = current ?? ''
  return value.trim() && value !== '美国货盘' ? ['美国货盘', value] : ['美国货盘']
}
