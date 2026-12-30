/**
 * 货盘仓库三区布局端到端 UI 验收（真实 Electron 渲染进程 + Playwright）。
 * 对照设计图：红区 7 Tab 顶栏 / 蓝区产品目录树 / 黄区产品列表；数据为 fixture 种子驱动（真实 pallet 表，2 条家具商品）。
 * 后端 API 用 page.route 拦截回放鉴权 mock（无需真实服务器/密钥/网络）。
 *
 * 运行：node tools/verify-pallet-warehouse-ui.cjs
 */
const { _electron: electron } = require('../server/node_modules/playwright-core')
const path = require('node:path')
const fs = require('node:fs')
const os = require('node:os')
const { spawnSync } = require('node:child_process')
const http = require('node:http')

function startMockServer(routes) {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url, 'http://local').pathname
    const body = routes[pathname]
    res.setHeader('content-type', 'application/json')
    if (!body) { res.statusCode = 404; res.end(JSON.stringify({ message: 'not mocked' })); return }
    res.end(JSON.stringify(body))
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)))
}

const ARTIFACTS = path.resolve(__dirname, '../artifacts/pallet-warehouse')
fs.mkdirSync(ARTIFACTS, { recursive: true })

const ownerProfile = {
  id: 'pw-ui-owner', email: 'owner@example.test', name: '老板', isOwner: true,
  status: 'ACTIVE', mustChangePassword: false, lastLoginAt: null,
  org: { id: 'pw-ui-org', name: '货盘验收组织' }, roles: [], permissions: 'ALL', stores: null
}

const HUB_TABS = ['入库处理', '全部产品', '地区货盘', '新品速递', '热销产品', '时节热品', '限时促销', '即将到货', '下架产品']

// 入库处理 Tab 的服务器采集池 mock（status=COLLECTED 原始采集 3 件）
const ERP_COLLECTED_MOCK = [
  { id: 'erp-c1', orgId: 'pw-ui-org', titleOriginal: '入库模拟产品 One', descriptionOriginal: '', costPrice: 12.5, shippingCost: null, currency: 'CNY', stockQuantity: null, dimensions: {}, weight: null, material: '', color: '', brand: '', category: '家具', variants: [], status: 'COLLECTED', changeFlag: 0, lastCrawledAt: null, createdAt: '2026-09-20T00:00:00.000Z', updatedAt: '2026-09-20T00:00:00.000Z', images: [], supplierId: 's1', sourceUrl: 'https://mock.invalid/c1', sourceProductId: 'C1001', sourceSku: '', collectedBy: 'owner', supplier: { id: 's1', code: '1688', name: '1688 模拟', patrolChannel: '' } },
  { id: 'erp-c2', orgId: 'pw-ui-org', titleOriginal: '入库模拟产品 Two', descriptionOriginal: '', costPrice: 33, shippingCost: null, currency: 'CNY', stockQuantity: null, dimensions: {}, weight: null, material: '', color: '', brand: '', category: '厨房用品', variants: [], status: 'COLLECTED', changeFlag: 0, lastCrawledAt: null, createdAt: '2026-09-21T00:00:00.000Z', updatedAt: '2026-09-21T00:00:00.000Z', images: [], supplierId: 's2', sourceUrl: 'https://mock.invalid/c2', sourceProductId: 'C2002', sourceSku: '', collectedBy: 'owner', supplier: { id: 's2', code: 'GIGACLOUD', name: '大健云仓模拟', patrolChannel: '' } },
  { id: 'erp-c3', orgId: 'pw-ui-org', titleOriginal: '入库模拟产品 Three', descriptionOriginal: '', costPrice: 8.8, shippingCost: null, currency: 'CNY', stockQuantity: null, dimensions: {}, weight: null, material: '', color: '', brand: '', category: '宠物用品', variants: [], status: 'COLLECTED', changeFlag: 0, lastCrawledAt: null, createdAt: '2026-09-22T00:00:00.000Z', updatedAt: '2026-09-22T00:00:00.000Z', images: [], supplierId: 's1', sourceUrl: 'https://mock.invalid/c3', sourceProductId: 'C3003', sourceSku: '', collectedBy: 'owner', supplier: { id: 's1', code: '1688', name: '1688 模拟', patrolChannel: '' } }
]

// 剩余 12 个二级类目：[名称, 三级登记数, 截图 slug]
const REMAINING_CATS = [
  ['外饰/改装/配件', 33, 'ext'],
  ['摩托车配附件', 30, 'moto'],
  ['车载电器', 18, 'elec'],
  ['车灯', 16, 'light'],
  ['美容养护', 18, 'care'],
  ['影音导航', 14, 'av'],
  ['安全/应急/自驾', 18, 'safety'],
  ['座垫脚垫', 16, 'cushion'],
  ['电动车', 16, 'ev'],
  ['汽车内饰改装', 16, 'refit'],
  ['汽车配件', 24, 'part'],
  ['整车', 12, 'vehicle']
]

// 汽摩及配件 23 个二级类目：[名称, 三级登记数, 截图 slug（仅 4 类出图）]
const QM_CATS = [
  ['发动系统', 18, 'engine'],
  ['电动车配件', 10, ''],
  ['车用仪表', 8, ''],
  ['电源、点火系统', 8, ''],
  ['冷却系统', 8, ''],
  ['行走系统', 10, ''],
  ['制动系统', 10, ''],
  ['传动系统', 10, ''],
  ['转向系统', 8, ''],
  ['库存汽摩配件', 6, ''],
  ['电动车控制器', 6, ''],
  ['摩托车', 10, 'moto'],
  ['商用车', 8, ''],
  ['汽摩产品制造设备', 8, ''],
  ['汽车维修设备', 10, ''],
  ['专用汽车', 8, ''],
  ['乘用车', 8, 'passenger'],
  ['加油站设备', 8, ''],
  ['汽摩及配件项目合作', 4, ''],
  ['停车场设备', 8, ''],
  ['汽摩及配件代理加盟', 4, ''],
  ['二手汽车', 6, ''],
  ['LED车灯', 8, 'led']
]

// 1688 新增 5 个一级类目：[一级名, [[二级名, 三级登记数], ...]]（名称/顺序/层级 100% 对齐 1688 公开类目树快照）
const NEW_1688_CATS = [
  ['服饰配件、饰品', [
    ['帽子/头巾', 10],
    ['手饰', 8],
    ['饰品配件', 1],
    ['发饰、头饰', 21],
    ['项饰', 5],
    ['围巾/丝巾/防晒衣', 11],
    ['眼镜及配件', 23],
    ['耳饰', 9],
    ['手套/袖套', 7],
    ['半成品饰品配件', 14],
    ['表', 20],
    ['腰带/腰链/腰封', 7],
    ['饰品挂饰', 2],
    ['儿童帽子/围巾/手套/配件', 4],
    ['衣饰', 7],
    ['服饰配件', 17],
    ['生活口罩、耳罩', 2],
    ['首饰套装', 1],
    ['儿童饰品', 6],
    ['珠宝饰品', 57],
    ['领部配件', 5],
    ['穿刺饰品', 6],
    ['饰品展示架', 1],
    ['围巾/帽子/手套 多件套', 6],
    ['服装展示道具', 7],
    ['脚饰脐饰及其他饰品', 5],
    ['佛珠/念珠', 1],
    ['饰品定制', 1],
    ['饰品保养鉴定', 1],
    ['天然半宝晶石饰品', 11],
    ['胸饰', 1],
    ['腰部饰品', 1],
    ['合成/人工珠宝玉石饰品', 5],
    ['服饰配件定制', 1],
    ['背饰', 1],
    ['古风饰品', 2],
    ['服饰项目合作', 1]
  ]],
  ['运动户外', [
    ['山地、野营用品', 26],
    ['瑜伽/健身服', 15],
    ['垂钓用品', 33],
    ['健身器材用品', 34],
    ['户外服装', 14],
    ['按摩保健', 7],
    ['运动护具', 12],
    ['骑行服配', 9],
    ['骑行零件', 24],
    ['运动休闲服装', 12],
    ['游泳用品', 17],
    ['运动鞋', 15],
    ['棋牌、休闲运动', 10],
    ['足球用品', 12],
    ['瑜伽用品', 10],
    ['运动户外辅助用品', 10],
    ['羽毛球、网球用品', 18],
    ['涉水运动用品', 19],
    ['运动、武术、球服', 8],
    ['滑雪用品', 18],
    ['高尔夫用品', 8],
    ['游艺设施', 13],
    ['户外鞋', 10],
    ['户外眼镜', 7],
    ['篮球用品', 7],
    ['冰鞋、轮滑、滑板', 5],
    ['射击、射箭用品', 1],
    ['登山、攀岩、攀冰用品', 1],
    ['乒乓球用品', 12],
    ['场地铺设器材', 1],
    ['骑行整车', 14],
    ['裁判、计时、计步用具', 5],
    ['台球用品', 4],
    ['拳击、搏击运动', 11],
    ['其他球类用品', 1],
    ['排球用品', 2],
    ['田径用品', 1],
    ['击剑、武术用品', 1],
    ['棒垒球、曲棍球用品', 4],
    ['体操用品', 1],
    ['马术用品', 1],
    ['球类配套器材', 5],
    ['橄榄球、壁球、手球', 4],
    ['其他运动休闲用品', 1],
    ['舞蹈、戏剧用品', 1],
    ['运动装备加工定制', 1],
    ['极限运动用品', 3],
    ['运动服饰加工定制', 1],
    ['保龄球用品', 3],
    ['库存娱乐休闲产品', 1],
    ['库存体育运动产品', 1],
    ['体育运动项目合作', 1]
  ]],
  ['日用餐厨饮具', [
    ['饮水用具', 48],
    ['餐具', 48],
    ['厨房工具', 83],
    ['烘焙用具', 31],
    ['锅、煲', 25],
    ['茶具', 36],
    ['咖啡具', 17],
    ['酒具', 25],
    ['厨用刀剪具', 25],
    ['烧烤用具', 24]
  ]],
  ['收纳清洁用具', [
    ['收纳防尘', 47],
    ['家务清洁用具', 45],
    ['整理用具', 16],
    ['卫浴整理用具', 34],
    ['厨房整理', 20],
    ['衣物晾晒洗护用具', 15]
  ]],
  ['家装建材', [
    ['简易家具', 25],
    ['商业、办公家具', 44],
    ['水暖五金', 21],
    ['家具五金、配件', 5],
    ['客厅家具', 39],
    ['门窗五金', 17],
    ['锁具', 14],
    ['卧室家具', 32],
    ['卫浴洁具', 20],
    ['厨卫五金', 14],
    ['餐厅家具', 19],
    ['儿童家具', 21],
    ['功能材料', 5],
    ['休闲、户外家具', 14],
    ['门、窗', 23],
    ['地板', 14],
    ['管件', 9],
    ['景观工程', 10],
    ['装饰线板', 5],
    ['木质材料', 11],
    ['建筑用粘合剂', 8],
    ['顶篷材料', 5],
    ['背景墙', 5],
    ['瓷砖', 6],
    ['石材石料', 9],
    ['书房家具', 1],
    ['管道系统', 7],
    ['梯类', 3],
    ['其他家装建材', 10],
    ['吊顶材料', 10],
    ['定制家具', 10],
    ['成套家具', 22],
    ['其他类型家具', 2],
    ['建筑项目合作', 1],
    ['装修及工程', 3]
  ]]
]

// 批2 新增 12 个一级类目（同 target-tree-batch2 权威快照，名称/顺序/层级 100% 一致）
const BATCH2_CATS = [
  ['家用电器', [
    ['个护电器', 54],
    ['厨房电器', 73],
    ['两季电器', 30],
    ['生活电器', 44],
    ['影音电器', 23],
    ['保健电器', 37],
    ['大家电', 43],
    ['母婴电器', 7],
    ['家用医疗电器（器械）', 15],
    ['智能家居系统', 1],
    ['家用电器加工', 1],
    ['家电项目合作', 1]
  ]],
  ['数码、电脑', [
    ['手机配件', 48],
    ['数码配件', 34],
    ['摄影摄像及配件', 48],
    ['智能设备', 46],
    ['数码产品', 20],
    ['电脑外设产品', 24],
    ['苹果专用配件', 13],
    ['电脑硬件及配件', 21],
    ['网络设备', 29],
    ['手机饰品', 8],
    ['平板电脑配件', 8],
    ['手机通讯', 4],
    ['电脑整机', 15],
    ['笔记本电脑配件', 9],
    ['直播设备及配件', 3],
    ['AR / VR 头显设备配件', 5],
    ['库存/二手电脑', 1],
    ['电脑项目合作', 1]
  ]],
  ['家纺家饰', [
    ['居家布艺', 23],
    ['地毯地垫', 4],
    ['套件类', 7],
    ['枕芯类', 10],
    ['被芯类', 10],
    ['毛巾、面巾', 6],
    ['窗帘门帘及配件', 17],
    ['毯类', 12],
    ['贴饰', 7],
    ['功能毛巾', 11],
    ['装饰框架', 4],
    ['钟', 6],
    ['装饰画、挂画', 9],
    ['浴巾、浴袍、浴裙、沙滩巾', 4],
    ['婴童家纺', 13],
    ['床垫床褥', 9],
    ['一次性巾类', 3],
    ['创意摆件', 10],
    ['夏凉品类', 15],
    ['酒店布草', 9],
    ['壁饰', 2],
    ['创意类毛巾', 5],
    ['婚庆家纺', 6],
    ['床上用品加工定制', 1],
    ['窗帘加工定制', 1],
    ['其他床上用品', 1],
    ['毛巾、巾类加工定制', 1],
    ['中巾', 1],
    ['家居软饰加工定制', 1],
    ['家居用品项目合作', 1]
  ]],
  ['箱包皮具', [
    ['女士包袋', 21],
    ['双肩背包', 11],
    ['化妆箱包', 2],
    ['旅行包、旅行袋', 1],
    ['运动包', 11],
    ['钱包', 3],
    ['箱包配件', 16],
    ['男士包袋', 8],
    ['旅行箱', 1],
    ['功能小包', 3],
    ['学生书包', 8],
    ['电脑包包', 4],
    ['儿童休闲箱包', 6],
    ['手机包', 1],
    ['数码包', 4],
    ['军迷包具', 5],
    ['艺术类箱包', 2],
    ['时尚口红包', 1],
    ['月子帽、妈咪包', 1],
    ['其他袋', 1],
    ['背包床、床中床', 1],
    ['其他箱', 1],
    ['痛包', 1],
    ['智能骑行箱', 1],
    ['其他包', 1]
  ]],
  ['个护/家清', [
    ['纸品湿巾', 24],
    ['口腔清洁护理', 18],
    ['美发产品', 16],
    ['身体清洁', 21],
    ['假发', 13],
    ['身体护理', 21],
    ['成人/女性护理', 15],
    ['衣物清洁护理', 18],
    ['除臭芳香用品', 18],
    ['厨卫清洁剂', 19],
    ['个护家清加工', 6],
    ['驱虫防蚊灭鼠杀虫用品', 11],
    ['家居清洁护理', 9],
    ['消毒抑菌用品', 12],
    ['地板清洁护理', 5],
    ['男性护理', 7]
  ]],
  ['美容护肤/彩妆', [
    ['美妆工具', 33],
    ['美甲产品', 19],
    ['面部护理', 19],
    ['面部彩妆', 14],
    ['眼部彩妆', 6],
    ['面膜、面膜粉', 6],
    ['香水', 6],
    ['唇部彩妆', 5],
    ['面部精华', 5],
    ['唇部护理', 7],
    ['眼部护理', 5],
    ['精油芳疗', 7],
    ['美容仪器', 3],
    ['专业线护肤', 10],
    ['男士护肤', 10],
    ['美妆日化加工', 12],
    ['外用液体敷料（医疗器械）', 6],
    ['纹绣用品', 6],
    ['美容代理加盟', 1],
    ['身体彩绘', 1]
  ]],
  ['玩具', [
    ['益智、科教玩具', 44],
    ['公仔、玩偶、娃娃', 12],
    ['新奇特玩具', 19],
    ['运动、休闲、传统玩具', 22],
    ['电动/遥控玩具', 15],
    ['模型玩具', 17],
    ['童车、背带', 14],
    ['过家家玩具', 9],
    ['婴儿玩具', 23],
    ['电子/发光玩具', 4],
    ['毛绒/布艺公仔玩具', 8],
    ['玩具配件', 1],
    ['充气玩具', 3],
    ['积木拼插类玩具', 6],
    ['娃娃及娃娃配件', 5],
    ['儿童音乐玩具', 5],
    ['其他类玩具', 1],
    ['玩具加工定制', 1],
    ['库存玩具', 1],
    ['玩具项目合作', 1],
    ['正版动漫形象', 1]
  ]],
  ['宠物及园艺', [
    ['猫狗用品', 18],
    ['宠物服饰、配饰', 12],
    ['猫/狗美容清洁用品', 26],
    ['园林资材', 6],
    ['水族世界', 28],
    ['花盆、花瓶', 6],
    ['小宠及用品', 22],
    ['猫/狗主粮', 5],
    ['其他宠物用品', 6],
    ['猫/狗零食', 6],
    ['宠物保健品', 10],
    ['宠物智能设备', 4],
    ['林业及园林业副产品', 4],
    ['宠物医药', 8],
    ['盆栽、盆景', 4],
    ['园林植物', 10],
    ['种子、种苗及种球', 5],
    ['花卉', 5],
    ['宠物活体', 2]
  ]],
  ['灯饰照明', [
    ['灯具灯饰', 12],
    ['台灯夜灯', 15],
    ['室外照明灯具', 27],
    ['照明电筒', 13],
    ['LED灯串', 2],
    ['无主灯照明', 8],
    ['专门用途灯具', 23],
    ['灯具配附件', 20],
    ['独立光源', 13],
    ['商业照明', 8],
    ['LED驱动与控制', 6],
    ['LED封装器件', 7],
    ['LED显示屏', 11],
    ['白炽灯', 10],
    ['指示灯具', 5],
    ['气体放电灯', 10],
    ['LED广告标识', 10],
    ['LED照明模组', 7],
    ['冷光源', 2],
    ['LED背光源', 4],
    ['其他照明工业', 1],
    ['其他LED', 3],
    ['电光源材料', 4],
    ['OLED', 3],
    ['库存照明器材', 1],
    ['LED生产及检测设备', 1],
    ['LED原料与辅料', 4],
    ['LED配套服务', 3],
    ['照明器材项目合作', 1],
    ['LED外延及芯片', 2]
  ]],
  ['电工电气', [
    ['电池', 10],
    ['电源', 11],
    ['插座', 17],
    ['电线、电缆', 27],
    ['开关', 35],
    ['充电器', 6],
    ['低压电器', 54],
    ['电热设备', 19],
    ['电动机', 11],
    ['绝缘材料', 10],
    ['充电桩', 10],
    ['插头', 5],
    ['配电输电设备', 14],
    ['发电机、发电机组', 7],
    ['工控系统及装备', 14],
    ['变压器', 19],
    ['通信线缆', 4],
    ['变频器', 5],
    ['库存电工电气产品', 1],
    ['电工电气辅材', 7],
    ['电力金具', 8],
    ['高压电器', 10],
    ['变送器', 8],
    ['电工电器成套设备', 4],
    ['工业机器人', 4],
    ['中高压电力产品', 4],
    ['主令电器', 4],
    ['电工电气项目合作', 1],
    ['电磁铁', 1],
    ['阀用电磁铁（新）', 1],
    ['变阻器', 1]
  ]],
  ['安全、防护', [
    ['手部防护', 12],
    ['交通安全设施', 24],
    ['足部防护', 8],
    ['呼吸防护', 8],
    ['安防监控设备', 13],
    ['工业及商用清洁', 15],
    ['安全网', 18],
    ['消防设备', 21],
    ['听力防护', 3],
    ['救生器材', 9],
    ['防静电产品', 17],
    ['报警器', 9],
    ['身体防护', 10],
    ['头部防护', 6],
    ['家居智能', 3],
    ['自然灾害防护', 11],
    ['坠落防护', 4],
    ['智能卡', 5],
    ['楼宇对讲设备', 4],
    ['防盗报警设备', 7],
    ['门禁考勤器材及系统', 8],
    ['气体检测仪', 13],
    ['安全标识', 4],
    ['安全检查设备', 6],
    ['面部防护', 4],
    ['眼部防护', 10],
    ['交通控制管理设备', 5],
    ['防身护具', 1],
    ['防爆器材', 12],
    ['室内安全检测', 6],
    ['防雷电设备', 3],
    ['监控传输设备', 3],
    ['其他安全防护设备', 1],
    ['洗眼器', 1],
    ['智能交通', 2],
    ['工业加湿器', 1],
    ['信息安全产品', 1],
    ['其他作业保护', 1],
    ['生物识别技术设备', 4],
    ['软梯、逃生梯', 1],
    ['监控记录设备', 4],
    ['交通检测设备', 3],
    ['安全防护产品项目合作', 1],
    ['库存、二手安防产品', 1]
  ]],
  ['新能源', [
    ['光伏产品及核心组件', 7],
    ['储能系统', 4],
    ['光伏零配件', 9],
    ['太阳能应用', 8],
    ['太阳能发电系统', 3],
    ['风电产品', 7],
    ['太阳能设备', 2],
    ['光伏组件原材料', 6],
    ['水力能源', 4],
    ['光伏配套设备', 3],
    ['氢能源', 2]
  ]]
]


// 居家日用品 7 个二级类目（对齐 1688 分类）：[名称, 三级登记数, 截图 slug（仅 2 类出图）]
const HOME_CATS = [
  ['居家日用', 18, 'daily'],
  ['挡风、遮阳、防雨工具', 8, ''],
  ['打火机及烟具', 8, ''],
  ['保暖贴/怀炉/保暖用品', 8, ''],
  ['酒店用品', 8, ''],
  ['秤', 8, ''],
  ['USB新奇特', 8, '']
]

// 五金工具（原五金、工具）39 个二级类目：[名称, 三级登记数, 截图 slug（仅 3 类出图）]
const HW_CATS = [
  ['紧固件、连接件', 11, 'fastener'],
  ['电动工具', 6, 'power'],
  ['园林五金工具', 8, ''],
  ['通用五金配件', 8, ''],
  ['维护工具', 8, ''],
  ['磨具磨料', 8, ''],
  ['组合工具', 8, ''],
  ['手动扳手', 8, ''],
  ['手动工具', 8, ''],
  ['工具耗材', 8, ''],
  ['钳类工具', 8, ''],
  ['泵', 8, ''],
  ['仓储设备', 8, ''],
  ['刀', 8, ''],
  ['工具刷', 8, ''],
  ['运输搬运设备', 8, ''],
  ['手动螺丝刀', 8, ''],
  ['阀门', 8, ''],
  ['气焊、气割器材', 8, ''],
  ['塑料加工', 8, ''],
  ['钳工工具', 8, ''],
  ['管道及配件', 8, ''],
  ['工艺礼品五金', 8, ''],
  ['钳工工作台', 8, ''],
  ['模型、手板', 8, ''],
  ['减速机、变速机', 8, ''],
  ['库存五金、工具', 8, ''],
  ['3D打印机', 8, ''],
  ['模具标准件', 8, ''],
  ['离合器', 8, ''],
  ['防爆工具', 8, ''],
  ['量仪', 8, 'measure'],
  ['刃具', 8, ''],
  ['电子焊接工具', 8, ''],
  ['办公文教五金', 8, ''],
  ['制动器', 8, ''],
  ['作业平台', 8, ''],
  ['五金工具项目合作', 4, ''],
  ['适老工具', 8, '']
]

// 办公文化（原办公、文化）42 个二级类目：[名称, 三级登记数(6), 截图 slug（仅 3 类出图）]
const OFFICE_CATS = [
  ['工艺品', 6, ''],
  ['气氛、布置用品', 6, ''],
  ['书写工具', 6, 'writing'],
  ['学习文具', 6, ''],
  ['仿真园艺', 6, ''],
  ['钥匙配饰', 6, ''],
  ['纸品本册', 6, ''],
  ['圣诞用品', 6, ''],
  ['美术、书法、绘图用品', 6, ''],
  ['办公收纳', 6, ''],
  ['展示用品', 6, ''],
  ['装订、胶粘、桌面用品', 6, ''],
  ['节庆用品', 6, ''],
  ['办公设备', 6, 'equipment'],
  ['商务礼品', 6, ''],
  ['婚庆用品', 6, ''],
  ['手账', 6, ''],
  ['乐器', 6, 'music'],
  ['行政用品', 6, ''],
  ['创意礼品', 6, ''],
  ['工艺摆件', 6, ''],
  ['办公用纸', 6, ''],
  ['文化用品', 6, ''],
  ['动漫/影视/明星周边', 6, ''],
  ['财务用品', 6, ''],
  ['宗教用品', 6, ''],
  ['耗材', 6, ''],
  ['书籍、出版物', 6, ''],
  ['聚会/魔术/演出用品', 6, ''],
  ['祭祀/殡葬用品', 6, ''],
  ['教学模型、器材', 6, ''],
  ['民间工艺品', 6, ''],
  ['工艺品配件', 6, ''],
  ['邮票/钱币/纪念币', 6, ''],
  ['实验室用品', 6, ''],
  ['古董/古玩/收藏', 6, ''],
  ['学习类电子产品', 6, ''],
  ['春节用品', 6, ''],
  ['乐器配件', 6, ''],
  ['西洋乐器', 6, ''],
  ['民族乐器', 6, ''],
  ['MIDI乐器/电脑音乐', 6, '']
]


;(async () => {
  const distDir = path.resolve(__dirname, '../node_modules/electron/dist')
  const executablePath = process.platform === 'win32'
    ? path.join(distDir, 'electron.exe')
    : process.platform === 'darwin'
      ? path.join(distDir, 'Electron.app/Contents/MacOS/Electron')
      : path.join(distDir, 'electron')
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pallet-wh-ui-'))
  const dbPath = path.join(userDataDir, 'sourcing-data.sqlite')
  const seed = spawnSync(executablePath, [path.resolve(__dirname, 'fixture-seed-pallet-warehouse.cjs'), dbPath], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, encoding: 'utf8'
  })
  if (seed.status !== 0) {
    console.error('fixture 种子失败：', seed.stdout, seed.stderr)
    process.exit(1)
  }
  console.log(seed.stdout.trim())

  // 主进程权限强校验直连服务器：page.route 拦不到主进程 fetch，必须起本地 mock HTTP 服务器
  const mockServer = await startMockServer({
    '/api/auth/me': ownerProfile,
    '/api/erp/capabilities': { canViewSource: true, canCollect: true, canEdit: true, canPricing: true, canResolveChanges: true },
    '/api/erp/products': { items: ERP_COLLECTED_MOCK, total: ERP_COLLECTED_MOCK.length, page: 1, pageSize: 100 }
  })
  const mockUrl = `http://127.0.0.1:${mockServer.address().port}`
  fs.writeFileSync(path.join(userDataDir, 'server-config.json'), JSON.stringify({ serverUrl: mockUrl }, null, 2))

  const app = await electron.launch({ executablePath, args: ['.', `--user-data-dir=${userDataDir}`], cwd: path.resolve(__dirname, '..'), env: { ...process.env, CODEX_UI_TEST: '1', YANDU_HOT_DIR: path.join(userDataDir, 'no-hot') } })
  let failures = 0
  const assert = (name, cond) => { if (cond) console.log(`  ✔ ${name}`); else { failures += 1; console.error(`  ✘ ${name}`) } }
  try {
    const pageErrors = []
    const page = await app.firstWindow()
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('dialog', dialog => dialog.accept())
    await page.waitForLoadState('domcontentloaded')

    await page.evaluate(({ profile, serverUrl }) => {
      localStorage.setItem('sourcing.server-url:v1', serverUrl)
      localStorage.setItem('sourcing.auth.tokens:v1', JSON.stringify({ accessToken: 'pw-ui-owner', refreshToken: 'pw-ui-owner', refreshTokenExpiresAt: '2099-01-01T00:00:00.000Z' }))
      localStorage.setItem('sourcing.auth.profile:v1', JSON.stringify(profile))
    }, { profile: ownerProfile, serverUrl: mockUrl })
    await page.reload()
    await page.waitForTimeout(1200)

    // 进入货盘仓库
    await page.locator('.sidebar').getByRole('button', { name: '货盘仓库', exact: true }).click()
    await page.waitForTimeout(700)

    // 红区：7 Tab 顶栏
    const tabBar = page.locator('.selection-module-nav.warehouse-flow-nav')
    assert('顶部筛选栏渲染 9 个 Tab', await tabBar.getByRole('button').count() === 9)
    assert('顶栏首位为入库处理', (await tabBar.getByRole('button').nth(0).innerText()).includes('入库处理'))
    assert('顶栏次位为全部产品', (await tabBar.getByRole('button').nth(1).innerText()).includes('全部产品'))
    assert('Tab 顺序与命名固定（地区货盘紧随全部产品）', JSON.stringify(await tabBar.getByRole('button').allInnerTexts()) === JSON.stringify(HUB_TABS))
    assert('pallet.add 直写链已移除', await page.evaluate(() => typeof window.desktop.pallet.add) === 'undefined')
    for (const tab of HUB_TABS) assert(`Tab 存在：${tab}`, await tabBar.getByRole('button', { name: tab, exact: true }).count() === 1)
    assert('默认选中全部产品', await tabBar.getByRole('button', { name: '全部产品', exact: true }).evaluate(el => el.classList.contains('active')))

    // 蓝区：产品目录树
    assert('左栏标题产品目录库', await page.getByRole('heading', { name: '产品目录库', exact: true }).isVisible())
    assert('左栏副标题与参考图一致', await page.getByText('大健云仓三级目录 · 支持人工调整', { exact: true }).isVisible())
    const allRow = page.locator('.catalog-all')
    assert('全部产品计数 2', (await allRow.innerText()).includes('2'))
    const pendingRow = page.locator('.catalog-group > button', { hasText: '待分目录' }).first()
    assert('待分目录计数 2（种子家具商品收敛进来）', (await pendingRow.innerText()).trim().endsWith('2'))
    assert('基线一级汽车用品计数 0', (await page.locator('.catalog-group > button', { hasText: '汽车用品' }).first().innerText()).trim().endsWith('0'))

    // 黄区：heading / switch / chips / 卡片
    assert('右栏 heading 小标 货盘仓库', await page.getByText('货盘仓库', { exact: true }).first().isVisible())
    assert('右栏 heading 全部货源 · 已存放', await page.getByText('全部货源 · 已存放', { exact: true }).isVisible())
    assert('标题旁徽标反映筛选数量=2', (await page.locator('.pallet-heading-title-row em').innerText()) === '2')
    assert('副文本已删除', await page.getByText('候选数据只归属于当前仓库').count() === 0)
    assert('方法 Tab 移入页头', await page.locator('.warehouse-page-heading .candidate-view-switch').count() === 1)
    assert('五段 switch 渲染', await page.locator('.candidate-view-switch button').count() === 5)
    assert('全部商品段默认 active', await page.locator('.candidate-view-switch button', { hasText: '全部商品' }).evaluate(el => el.classList.contains('active')))
    const chips = await page.locator('.candidate-zone-summary').innerText()
    assert('chips 含货盘商品 2 / 采集批次 — / 当前显示 2', chips.includes('货盘商品') && chips.includes('2') && chips.includes('—'))
    assert('商品卡渲染 2 张', await page.locator('.product-card').count() === 2)
    assert('真实商品无评分徽章', await page.locator('.score-badge').count() === 0)
    assert('首卡种子图已加载', await page.locator('.product-image img').first().evaluate(img => img.complete && img.naturalWidth > 0))
    await page.screenshot({ path: path.join(ARTIFACTS, '01-layout.png') })

    // 交互：Tab 切换空态
    await tabBar.getByRole('button', { name: '热销产品', exact: true }).click()
    await page.waitForTimeout(300)
    assert('热销产品 Tab 显示空态', await page.locator('.empty-state').isVisible())
    assert('空态时卡片为 0', await page.locator('.product-card').count() === 0)
    await page.screenshot({ path: path.join(ARTIFACTS, '02-empty.png') })
    await tabBar.getByRole('button', { name: '新品速递', exact: true }).click()
    await page.waitForTimeout(300)
    assert('新品速递仅显示近 1 周 1 卡', await page.locator('.product-card').count() === 1)
    assert('新品速递首卡 300001', (await page.locator('.product-card').first().innerText()).includes('300001'))
    assert('8 天前存放商品不进新品速递', (await page.locator('.candidate-catalog-main').innerText()).includes('300002') === false)
    await page.screenshot({ path: path.join(ARTIFACTS, '13-tab-newarrivals.png') })
    await tabBar.getByRole('button', { name: '全部产品', exact: true }).click()
    await page.waitForTimeout(300)
    assert('切回全部产品恢复 2 卡', await page.locator('.product-card').count() === 2)

    // 交互：类目过滤（待分目录虚拟桶：钉末位、无二级、显示原类目）
    await page.locator('.catalog-group > button', { hasText: '汽车用品' }).first().click()
    await page.waitForTimeout(300)
    assert('零计数基线类目显示空态', await page.locator('.empty-state').isVisible())
    await pendingRow.click()
    await page.waitForTimeout(300)
    assert('待分目录显示 2 张原家具商品卡', await page.locator('.product-card').count() === 2)
    assert('待分目录商品卡显示原类目提示', (await page.locator('.pending-origin-fact').first().innerText()).includes('家具'))
    assert('待分目录不展开二级也不弹三级', await page.locator('.catalog-group > div button').count() === 0 && await page.locator('.tertiary-flyout').count() === 0)
    await allRow.click()
    await page.waitForTimeout(300)
    assert('回全部产品时兜底商品仍标注原类目', await page.locator('.pending-origin-fact').count() === 2)

    // 汽车用品类目体系：一级 → 14 二级 → 汽车内饰用品 35 三级图标
    const autoRow = page.locator('.catalog-group button', { hasText: '汽车用品' }).first()
    assert('一级汽车用品存在且计数 0', (await autoRow.innerText()).trim().endsWith('0'))
    await autoRow.click()
    await page.waitForTimeout(300)
    assert('汽车用品展开 14 个二级', await page.locator('.catalog-group > div button').count() === 14)
    await page.locator('.catalog-group > div button', { hasText: '汽车内饰用品' }).click()
    await page.waitForTimeout(300)
    assert('汽车内饰 flyout 标题正确', (await page.locator('.tertiary-flyout > div:first-child > b').innerText()) === '汽车内饰用品')
    assert('汽车内饰 flyout 35 个三级选项', await page.locator('.tertiary-icon-grid button').count() === 35)
    const tertiaryImgs = page.locator('.tertiary-icon-grid button i img')
    assert('每个三级选项均配置商品缩略图标', await tertiaryImgs.count() === 35)
    assert('三级图标图片全部加载成功', await tertiaryImgs.evaluateAll(imgs => imgs.every(img => img.complete && img.naturalWidth > 0)))
    assert('三级图标不再使用 emoji 占位', (await page.locator('.tertiary-icon-grid button i').evaluateAll(nodes => nodes.every(node => node.querySelector('img') !== null))))
    const firstIconImg = page.locator('.tertiary-icon-grid button i img').first()
    const iconRadius = await firstIconImg.evaluate(el => getComputedStyle(el).borderRadius)
    const iconBox = await firstIconImg.boundingBox()
    const discBox = await page.locator('.tertiary-icon-grid button i').first().boundingBox()
    assert('三级缩略图标为圆形裁切', iconRadius === '50%' || (!!iconBox && parseFloat(iconRadius) >= iconBox.width / 2 - 1))
    assert('圆形图标外露灰色圆底环', !!iconBox && !!discBox && iconBox.width < discBox.width && iconBox.height < discBox.height)
    assert('flyout 首项为其他汽车内饰用品', (await page.locator('.tertiary-icon-grid button span').first().innerText()) === '其他汽车内饰用品')
    assert('flyout 含方向盘套选项', await page.locator('.tertiary-icon-grid button', { hasText: '方向盘套' }).count() === 1)
    await page.screenshot({ path: path.join(ARTIFACTS, '04-auto-flyout.png') })
    await page.locator('.tertiary-icon-grid button', { hasText: '方向盘套' }).click()
    await page.waitForTimeout(300)
    assert('选中汽车三级后 flyout 关闭', await page.locator('.tertiary-flyout').count() === 0)
    assert('汽车三级类目右区空态', await page.locator('.empty-state').isVisible())
    assert('汽车三级当前显示 0', (await page.locator('.candidate-zone-summary span').last().innerText()).includes('0'))
    await page.screenshot({ path: path.join(ARTIFACTS, '03-auto-category.png') })

    // 车身及附件三级图标体系（27 项）
    await page.locator('.catalog-group > div button', { hasText: '车身及附件' }).click()
    await page.waitForTimeout(300)
    assert('车身及附件 flyout 标题正确', (await page.locator('.tertiary-flyout > div:first-child > b').innerText()) === '车身及附件')
    assert('车身及附件 flyout 27 个三级选项', await page.locator('.tertiary-icon-grid button').count() === 27)
    const bodyImgs = page.locator('.tertiary-icon-grid button i img')
    assert('车身及附件全部三级选项配置缩略图标', await bodyImgs.count() === 27)
    assert('车身及附件图标全部圆形裁切且加载', await bodyImgs.evaluateAll(imgs => imgs.every(img => { const r = getComputedStyle(img).borderRadius; const w = img.getBoundingClientRect().width; return img.complete && img.naturalWidth > 0 && (r === '50%' || parseFloat(r) >= w / 2 - 1) })))
    assert('车身及附件 flyout 首项为其他车身及附件', (await page.locator('.tertiary-icon-grid button span').first().innerText()) === '其他车身及附件')
    await page.screenshot({ path: path.join(ARTIFACTS, '06-body-flyout.png') })

    // 剩余 12 个二级类目：flyout 三级选项数量 + 全量圆形缩略图
    for (const [catName, catCount, catSlug] of REMAINING_CATS) {
      await page.locator('.catalog-group > div button', { hasText: catName }).click()
      await page.waitForTimeout(250)
      assert(`${catName} flyout ${catCount} 个三级选项`, await page.locator('.tertiary-icon-grid button').count() === catCount)
      const catImgs = page.locator('.tertiary-icon-grid button i img')
      assert(`${catName} 图标全部圆形裁切且加载`, await catImgs.evaluateAll(imgs => imgs.length > 0 && imgs.every(img => { const r = getComputedStyle(img).borderRadius; const w = img.getBoundingClientRect().width; return img.complete && img.naturalWidth > 0 && (r === '50%' || parseFloat(r) >= w / 2 - 1) })))
      await page.screenshot({ path: path.join(ARTIFACTS, `07-${catSlug}.png`) })
    }

    // 汽摩及配件一级类目：23 二级 + 三级图标循环
    const qmRow = page.locator('.catalog-group button', { hasText: '汽摩及配件' }).first()
    assert('一级汽摩及配件存在且计数 0', (await qmRow.innerText()).trim().endsWith('0'))
    await qmRow.click()
    await page.waitForTimeout(300)
    assert('汽摩及配件展开 23 个二级', await page.locator('.catalog-group > div button').count() === 23)
    for (const [catName, catCount, catSlug] of QM_CATS) {
      await page.locator('.catalog-group > div button span').filter({ hasText: new RegExp(`^${catName}$`) }).first().click()
      await page.waitForTimeout(250)
      assert(`汽摩-${catName} flyout ${catCount} 个三级选项`, await page.locator('.tertiary-icon-grid button').count() === catCount)
      const qmImgs = page.locator('.tertiary-icon-grid button i img')
      assert(`汽摩-${catName} 图标全部圆形裁切且加载`, await qmImgs.evaluateAll(imgs => imgs.length > 0 && imgs.every(img => { const r = getComputedStyle(img).borderRadius; const w = img.getBoundingClientRect().width; return img.complete && img.naturalWidth > 0 && (r === '50%' || parseFloat(r) >= w / 2 - 1) })))
      if (catSlug) await page.screenshot({ path: path.join(ARTIFACTS, `08-qm-${catSlug}.png`) })
    }

    // 居家日用品一级类目：7 二级（对齐 1688）+ 三级图标循环
    const homeRow = page.locator('.catalog-group button', { hasText: '居家日用品' }).first()
    assert('一级居家日用品存在且计数 0', (await homeRow.innerText()).trim().endsWith('0'))
    await homeRow.click()
    await page.waitForTimeout(300)
    assert('居家日用品展开 7 个二级', await page.locator('.catalog-group > div button').count() === 7)
    const homeNames = await page.locator('.catalog-group > div button span').evaluateAll(els => els.map(el => (el.textContent || '').trim()))
    assert('居家日用品二级名称与顺序对齐 1688', JSON.stringify(homeNames) === JSON.stringify(HOME_CATS.map(item => item[0])))
    for (const removed of ['收纳用品', '清洁用具', '厨房日用']) {
      assert(`居家日用品已删除二级 ${removed} 不再显示`, await page.locator('.catalog-group > div button', { hasText: removed }).count() === 0)
    }
    for (const [catName, catCount, catSlug] of HOME_CATS) {
      await page.locator('.catalog-group > div button span').filter({ hasText: new RegExp(`^${catName}$`) }).first().click()
      await page.waitForTimeout(250)
      assert(`居家-${catName} flyout ${catCount} 个三级选项`, await page.locator('.tertiary-icon-grid button').count() === catCount)
      const homeImgs = page.locator('.tertiary-icon-grid button i img')
      assert(`居家-${catName} 图标全部圆形裁切且加载`, await homeImgs.evaluateAll(imgs => imgs.length > 0 && imgs.every(img => { const r = getComputedStyle(img).borderRadius; const w = img.getBoundingClientRect().width; return img.complete && img.naturalWidth > 0 && (r === '50%' || parseFloat(r) >= w / 2 - 1) })))
      if (catSlug) await page.screenshot({ path: path.join(ARTIFACTS, `09-home-${catSlug}.png`) })
    }

    // 五金工具一级类目（改名后）：39 二级 + 三级图标循环
    const hwRow = page.locator('.catalog-group > button', { hasText: '五金工具' }).first()
    assert('一级五金工具存在且计数 0', (await hwRow.innerText()).trim().endsWith('0'))
    await hwRow.click()
    await page.waitForTimeout(300)
    assert('五金工具展开 39 个二级', await page.locator('.catalog-group > div button').count() === 39)
    for (const [catName, catCount, catSlug] of HW_CATS) {
      await page.locator('.catalog-group > div button span').filter({ hasText: new RegExp(`^${catName}$`) }).first().click()
      await page.waitForTimeout(250)
      assert(`五金-${catName} flyout ${catCount} 个三级选项`, await page.locator('.tertiary-icon-grid button').count() === catCount)
      const hwImgs = page.locator('.tertiary-icon-grid button i img')
      assert(`五金-${catName} 图标全部圆形裁切且加载`, await hwImgs.evaluateAll(imgs => imgs.length > 0 && imgs.every(img => { const r = getComputedStyle(img).borderRadius; const w = img.getBoundingClientRect().width; return img.complete && img.naturalWidth > 0 && (r === '50%' || parseFloat(r) >= w / 2 - 1) })))
      if (catSlug) await page.screenshot({ path: path.join(ARTIFACTS, `10-hw-${catSlug}.png`) })
    }

    // 办公文化一级类目（改名后）：42 二级 + 三级图标循环
    const officeRow = page.locator('.catalog-group > button', { hasText: '办公文化' }).first()
    assert('一级办公文化存在且计数 0', (await officeRow.innerText()).trim().endsWith('0'))
    await officeRow.click()
    await page.waitForTimeout(300)
    assert('办公文化展开 42 个二级', await page.locator('.catalog-group > div button').count() === 42)
    for (const [catName, catCount, catSlug] of OFFICE_CATS) {
      await page.locator('.catalog-group > div button span').filter({ hasText: new RegExp(`^${catName}$`) }).first().click()
      await page.waitForTimeout(250)
      assert(`办公-${catName} flyout ${catCount} 个三级选项`, await page.locator('.tertiary-icon-grid button').count() === catCount)
      const officeImgs = page.locator('.tertiary-icon-grid button i img')
      assert(`办公-${catName} 图标全部圆形裁切且加载`, await officeImgs.evaluateAll(imgs => imgs.length > 0 && imgs.every(img => { const r = getComputedStyle(img).borderRadius; const w = img.getBoundingClientRect().width; return img.complete && img.naturalWidth > 0 && (r === '50%' || parseFloat(r) >= w / 2 - 1) })))
      if (catSlug) await page.screenshot({ path: path.join(ARTIFACTS, `11-office-${catSlug}.png`) })
    }

    // 1688 新增 5 个一级类目：二级名称/顺序 + 每个二级 flyout 三级数与图标加载
    const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    for (const [topName, subList] of [...NEW_1688_CATS, ...BATCH2_CATS]) {
      const topRow = page.locator('.catalog-group > button', { hasText: topName }).first()
      assert(`一级${topName}存在且计数 0`, (await topRow.innerText()).trim().endsWith('0'))
      await topRow.click()
      await page.waitForTimeout(300)
      assert(`${topName}展开 ${subList.length} 个二级`, await page.locator('.catalog-group > div button').count() === subList.length)
      const subNames = await page.locator('.catalog-group > div button span').evaluateAll(els => els.map(el => (el.textContent || '').trim()))
      assert(`${topName}二级名称与顺序对齐 1688`, JSON.stringify(subNames) === JSON.stringify(subList.map(item => item[0])))
      for (const [subName, subCount] of subList) {
        await page.locator('.catalog-group > div button span').filter({ hasText: new RegExp(`^${escRe(subName)}$`) }).first().click()
        await page.waitForTimeout(200)
        assert(`${topName}-${subName} flyout ${subCount} 个三级选项`, await page.locator('.tertiary-icon-grid button').count() === subCount)
        const newImgs = page.locator('.tertiary-icon-grid button i img')
        assert(`${topName}-${subName} 图标全部圆形裁切且加载`, await newImgs.evaluateAll(imgs => imgs.every(img => { const r = getComputedStyle(img).borderRadius; const w = img.getBoundingClientRect().width; return img.complete && img.naturalWidth > 0 && (r === '50%' || parseFloat(r) >= w / 2 - 1) })))
        assert(`${topName}-${subName} 每个三级选项均为 img 或 emoji（无 base64 文本）`, await page.locator('.tertiary-icon-grid button').evaluateAll(btns => btns.every(b => { const i = b.querySelector('i'); const img = i.querySelector('img'); if (img) return img.complete && img.naturalWidth > 0; const t = (i.textContent || '').trim(); return t.length > 0 && !t.startsWith('data:') })))
      }
    }

    // 已删除一级类目不再显示（红框删除项）
    const REMOVED_CATS = ['健身与运动', '卫浴与水龙头', '厨房用品', '宠物用品', '玩具', '照明', '家居用品与装饰', '旅行用品', '家具', '花园与户外', '汽车配件与运输', '五金、工具', '办公、文化']
    for (const name of REMOVED_CATS) {
      assert(`已删除类目 ${name} 不再显示`, await page.locator('.catalog-group button', { hasText: name }).count() === 0)
    }

    // 一级类目顺序断言（用户指定顺序）
    const catOrder = await page.locator('.catalog-group > button').evaluateAll(btns => btns.map(b => (b.querySelector('span')?.textContent || '').trim()))
    assert('一级类目顺序为 22 个基线项 + 末位待分目录', JSON.stringify(catOrder) === JSON.stringify(['汽车用品', '汽摩及配件', '五金工具', '办公文化', '居家日用品', '服饰配件、饰品', '运动户外', '日用餐厨饮具', '收纳清洁用具', '家装建材', '家用电器', '数码、电脑', '家纺家饰', '箱包皮具', '个护/家清', '美容护肤/彩妆', '玩具', '宠物及园艺', '灯饰照明', '电工电气', '安全、防护', '新能源', '待分目录']))

    // 交互：搜索过滤
    await allRow.click()
    await page.locator('.candidate-filterbar input').fill('Alpha')
    await page.waitForTimeout(300)
    assert('搜索 Alpha 过滤为 1 卡', await page.locator('.product-card').count() === 1)
    assert('当前显示联动为 1', (await page.locator('.candidate-zone-summary').innerText()).includes('1'))
    await page.locator('.candidate-filterbar input').fill('')
    await page.waitForTimeout(300)
    assert('清空搜索恢复 2 卡', await page.locator('.product-card').count() === 2)

    // 交互：批量管理
    await page.getByRole('button', { name: '批量管理', exact: true }).click()
    await page.waitForTimeout(300)
    assert('批量管理展开 batchbar', await page.locator('.candidate-batchbar').isVisible())
    await page.locator('.candidate-batchbar input[type="checkbox"]').check()
    await page.waitForTimeout(200)
    assert('全选后已选 2 个', (await page.locator('.candidate-batchbar').innerText()).includes('2'))
    await page.getByRole('button', { name: '退出批量', exact: true }).click()
    await page.waitForTimeout(200)
    assert('退出批量收起 batchbar', await page.locator('.candidate-batchbar').count() === 0)

    // 入库处理 Tab：同步 COLLECTED mock → 待确认 3 卡 → 补标签/编辑/确认/驳回
    await tabBar.getByRole('button', { name: '入库处理', exact: true }).click()
    await page.waitForTimeout(900)
    assert('入库处理显示 3 卡待确认', await page.locator('.product-card').count() === 3)
    assert('入库处理 chips 待确认 3', (await page.locator('.candidate-zone-summary').innerText()).includes('3'))
    const inboundFirst = page.locator('.product-card').first()
    await inboundFirst.locator('.inbound-tag-input').fill('重点')
    await inboundFirst.locator('.product-tags button', { hasText: '添加' }).click()
    await page.waitForTimeout(300)
    assert('补标签后芯片出现', (await inboundFirst.locator('.product-tags').innerText()).includes('重点'))
    await inboundFirst.getByRole('button', { name: '重新编辑', exact: true }).click()
    await page.waitForTimeout(200)
    await inboundFirst.locator('.inbound-edit-form label').first().locator('input').fill('入库改题 Inbound Edited')
    await inboundFirst.getByRole('button', { name: '保存', exact: true }).click()
    await page.waitForTimeout(300)
    assert('编辑保存后卡面标题更新', (await inboundFirst.locator('.product-info b').innerText()).includes('入库改题 Inbound Edited'))
    await page.screenshot({ path: path.join(ARTIFACTS, '14-inbound-panel.png') })
    await inboundFirst.getByRole('button', { name: '确认入库', exact: true }).click()
    await page.waitForTimeout(400)
    assert('确认入库后待确认余 2 卡', await page.locator('.product-card').count() === 2)
    await page.screenshot({ path: path.join(ARTIFACTS, '14-inbound-confirmed.png') })
    const palletAfterConfirm = await page.evaluate(() => window.desktop.pallet.list())
    assert('确认入库双写货盘存放', palletAfterConfirm.some(entry => entry.title === '入库改题 Inbound Edited'))
    const warehouseAfterConfirm = await page.evaluate(() => window.desktop.warehouses.list())
    assert('确认入库双写正式入库', warehouseAfterConfirm.some(entry => entry.title === '入库改题 Inbound Edited' && entry.status === 'ACTIVE'))
    await page.locator('.product-card').first().getByRole('button', { name: '驳回', exact: true }).click()
    await page.waitForTimeout(300)
    assert('驳回后待确认余 1 卡', await page.locator('.product-card').count() === 1)
    await tabBar.getByRole('button', { name: '全部产品', exact: true }).click()
    await page.waitForTimeout(400)
    assert('全部产品含确认入库件共 3 卡', await page.locator('.product-card').count() === 3)

    const confirmedWarehouse = warehouseAfterConfirm.find(entry => entry.title === '入库改题 Inbound Edited')
    await page.evaluate(({ id, token }) => window.desktop.warehouses.delist(id, '供应商停售', token), { id: confirmedWarehouse.id, token: 'pw-ui-owner' })
    await tabBar.getByRole('button', { name: '下架产品', exact: true }).click()
    await page.waitForTimeout(400)
    const delistedCard = page.locator('.delisted-product-card', { hasText: '入库改题 Inbound Edited' })
    assert('下架产品 Tab 展示真实数据', await delistedCard.count() === 1)
    assert('下架卡展示原因与时间', (await delistedCard.innerText()).includes('供应商停售') && (await delistedCard.innerText()).includes('下架时间'))
    assert('下架后全部货盘隐藏该商品', !(await page.evaluate(() => window.desktop.pallet.list())).some(entry => entry.title === '入库改题 Inbound Edited'))
    await delistedCard.getByRole('button', { name: '恢复上架', exact: true }).click()
    await page.waitForTimeout(400)
    assert('恢复上架后下架列表清空', await page.locator('.delisted-product-card').count() === 0)
    assert('恢复上架后货盘仍等待最终确认', !(await page.evaluate(() => window.desktop.pallet.list())).some(entry => entry.title === '入库改题 Inbound Edited'))
    await tabBar.getByRole('button', { name: '入库处理', exact: true }).click()
    const restoredInboundCard = page.locator('.product-card', { hasText: `Item Code ${confirmedWarehouse.productId}` })
    await restoredInboundCard.waitFor({ state: 'visible', timeout: 8000 })
    assert('恢复上架后进入入库处理待确认', await restoredInboundCard.count() === 1)
    await restoredInboundCard.getByRole('button', { name: '确认入库', exact: true }).click()
    await page.waitForTimeout(400)
    await tabBar.getByRole('button', { name: '全部产品', exact: true }).click()
    await page.waitForTimeout(400)
    assert('恢复商品最终确认后货盘重新可见', await page.locator('.product-card', { hasText: confirmedWarehouse.productId }).count() === 1)

    assert('验收过程无渲染进程未捕获异常', pageErrors.length === 0)
    if (pageErrors.length) console.error(pageErrors)
  } catch (error) {
    failures += 1
    console.error('[verify-pallet-warehouse-ui] 异常：', error)
  } finally {
    console.log(`\n[verify-pallet-warehouse-ui] 失败 ${failures} 项；截图输出 → ${ARTIFACTS}`)
    mockServer.close()
    await app.close()
    process.exit(failures === 0 ? 0 : 1)
  }
})()
