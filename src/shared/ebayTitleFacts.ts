/** 原标优化事实指纹：原标题＋下载页正文＋属性；确认链据此重算比对判旧，不绑市场快照 */
export function ebayTitleFactsKey(originalTitle:string,description:string,specifics:Array<{name:string;value:string}>):string{
  const specs=[...specifics].map(item=>`${item.name.trim().toLowerCase()}=${item.value.trim().toLowerCase()}`).sort().join('|')
  const payload=`${originalTitle.trim().toLowerCase()}\n${description.trim()}\n${specs}`
  let hash=5381
  for(let index=0;index<payload.length;index+=1)hash=((hash<<5)+hash+payload.charCodeAt(index))|0
  return `facts:${(hash>>>0).toString(36)}:${payload.length}`
}
