export function supplyRegionOptions(current: string): string[] {
  return current.trim() && current !== '美国货盘' ? ['美国货盘', current] : ['美国货盘']
}
