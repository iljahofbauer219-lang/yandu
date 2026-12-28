export const EBAY_ACTIVE_SKU_PAGE_SIZE = 200

export interface EbayActiveSkuRow {
  listingId: string
  sku: string
  title: string
  price: string
}

export function buildEbayActiveSkuFetchUrl(offset: number, limit = EBAY_ACTIVE_SKU_PAGE_SIZE): string {
  const safeOffset = Math.max(0, Math.trunc(offset))
  const safeLimit = Math.max(1, Math.min(200, Math.trunc(limit)))
  return `https://www.ebay.com/sh/lst/active?limit=${safeLimit}&offset=${safeOffset}&sort=title`
}

export function buildEbayActiveSkuFetchPageScript(offset: number, limit = EBAY_ACTIVE_SKU_PAGE_SIZE): string {
  const url = buildEbayActiveSkuFetchUrl(offset, limit)
  return `(async () => {
    try {
      const resp = await fetch(${JSON.stringify(url)}, { credentials:'include', headers: { accept: 'text/html' } });
      const html = await resp.text();
      const respUrl = resp.url || '';
      const head = html.slice(0, 20000).toLowerCase();
      const login = /signin\\.ebay\\.|\\/signin/.test(respUrl.toLowerCase()) || /<input[^>]+(?:id=["']userid["']|type=["']password["'])/i.test(head);
      const risk = /splashui\\/challenge|captcha|pardon the interruption|安全验证|人机验证/.test(respUrl + ' ' + html.slice(0, 60000));
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const clean = (node) => {
        if (!node) return '';
        const clone = node.cloneNode(true);
        clone.querySelectorAll('.clipped,[class*="clipped"]').forEach(el => el.remove());
        return (clone.textContent || '').replace(/[\\u200b-\\u200f\\ufeff]/g, '').replace(/\\s+/g, ' ').trim();
      };
      const text = (doc.body && doc.body.textContent || '').replace(/\\s+/g, ' ');
      const countMatch = text.match(/管理在售物品\\(([\\d,]+)\\)/) || text.match(/([\\d,]+)\\s+(?:results|Results|items)/);
      const expectedTotal = countMatch ? Number(String(countMatch[1]).replace(/,/g, '')) : null;
      const rows = Array.from(doc.querySelectorAll('tr.grid-row[data-id]')).map(tr => {
        const listingId = (tr.getAttribute('data-id') || '').trim();
        const sku = clean(tr.querySelector('td[class*="listingSKU"]'));
        const title = clean(tr.querySelector('td[class*="__title"] a[href*="/itm/"]')) || clean(tr.querySelector('td[class*="__title"]'));
        const price = clean(tr.querySelector('td[class*="__price"]'));
        return { listingId, sku, title, price };
      }).filter(r => /^\\d{6,}$/.test(r.listingId));
      const sortStripped = new URL(respUrl || ${JSON.stringify(url)}, 'https://www.ebay.com').searchParams.get('sort') !== 'title';
      return { status: resp.status, respUrl, login, risk, sortStripped, expectedTotal, rows };
    } catch (err) {
      return { status: 0, respUrl: '', login: false, risk: false, sortStripped: false, expectedTotal: null, rows: [], error: String((err && err.message) || err) };
    }
  })()`
}

export function evaluateEbayActiveSkuPage(input: {
  offset: number
  limit?: number
  status: number
  respUrl: string
  login: boolean
  risk: boolean
  sortStripped: boolean
  expectedTotal: number | null
  rows: ReadonlyArray<{ listingId?: unknown; sku?: unknown; title?: unknown; price?: unknown }>
}): { ok: boolean; reason: string; rows: EbayActiveSkuRow[]; done: boolean } {
  const limit = input.limit || EBAY_ACTIVE_SKU_PAGE_SIZE
  if (input.login || input.status === 401) {
    return { ok: false, reason: 'eBay 店铺登录会话已失效，请先完成店铺登录后重试', rows: [], done: false }
  }
  if (input.risk) {
    return { ok: false, reason: 'eBay 触发人机安全验证，已停止 SKU 补抓；请先在店铺浏览器中完成人工验证', rows: [], done: false }
  }
  if (input.status !== 200) {
    return { ok: false, reason: `Seller Hub 在售列表读取失败（HTTP ${input.status}），已停止 SKU 补抓且未改动任何数据`, rows: [], done: false }
  }
  if (input.sortStripped) {
    return { ok: false, reason: 'Seller Hub 深翻页排序参数被剥离，已停止 SKU 补抓且未改动任何数据', rows: [], done: false }
  }
  const seen = new Set<string>()
  const rows: EbayActiveSkuRow[] = []
  for (const raw of input.rows || []) {
    const listingId = String(raw?.listingId || '').trim()
    if (!/^\d{6,}$/.test(listingId) || seen.has(listingId)) continue
    seen.add(listingId)
    rows.push({
      listingId,
      sku: String(raw?.sku || '').trim(),
      title: String(raw?.title || '').replace(/[\u200b-\u200f\ufeff]/g, '').replace(/\s+/g, ' ').trim(),
      price: String(raw?.price || '').trim()
    })
  }
  const rawCount = (input.rows || []).length
  const done = input.expectedTotal !== null ? input.offset + rawCount >= input.expectedTotal : rawCount < limit
  if (!done && rawCount === 0) {
    return { ok: false, reason: 'Seller Hub 在售列表深翻页提前返回空行，SKU 补抓未完成，未改动任何数据', rows: [], done: false }
  }
  return { ok: true, reason: '', rows, done }
}
