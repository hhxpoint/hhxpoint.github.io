import type { ImageMetadata } from 'astro'
import birdTitle from '../assets/games/bird-cicada-title.webp'
import birdChase from '../assets/games/bird-cicada-chase.webp'
import birdDuel from '../assets/games/bird-cicada-duel.webp'
import birdAc from '../assets/games/bird-cicada-ac.webp'
import birdKo from '../assets/games/bird-cicada-ko.webp'
import birdFirefly from '../assets/games/bird-cicada-firefly.webp'
import dusk1 from '../assets/games/toward-dusk-1.webp'
import dusk2 from '../assets/games/toward-dusk-2.webp'
import duskAfternoon from '../assets/games/toward-dusk-afternoon.webp'
import pelican1 from '../assets/games/pelican-1.webp'
import pelican2 from '../assets/games/pelican-2.webp'
import pelicanSurge from '../assets/games/pelican-surge.webp'
import pelicanHarbor from '../assets/games/pelican-harbor.webp'
import prince1 from '../assets/games/prince-1.webp'
import prince2 from '../assets/games/prince-2.webp'
import princeTitle from '../assets/games/prince-title.webp'
import princeLamp from '../assets/games/prince-lamp.webp'
import tanghulu1 from '../assets/games/tanghulu-1.webp'
import tanghulu2 from '../assets/games/tanghulu-2.webp'
import tanghuluTitle from '../assets/games/tanghulu-title.webp'

import nai0 from '../assets/games/nailong-0.webp'
import nai1 from '../assets/games/nailong-1.webp'
import nai2 from '../assets/games/nailong-2.webp'
import nai3 from '../assets/games/nailong-3.webp'
import nai4 from '../assets/games/nailong-4.webp'
import nai5 from '../assets/games/nailong-5.webp'
import nai6 from '../assets/games/nailong-6.webp'

import runnerHarborAds from '../assets/games/runner-harbor-ads.webp'
import runnerHarborAerial from '../assets/games/runner-harbor-aerial.webp'
import runnerDuskScope from '../assets/games/runner-dusk-scope.webp'
import runnerReactor from '../assets/games/runner-reactor.webp'
import runnerDunes from '../assets/games/runner-dunes.webp'
import runnerGungame from '../assets/games/runner-gungame.webp'
import runnerLab from '../assets/games/runner-lab.webp'
import runnerWorkshop from '../assets/games/runner-workshop.webp'
import runnerArsenal from '../assets/games/runner-arsenal.webp'
import runnerResults from '../assets/games/runner-results.webp'

import xxSunset from '../assets/games/xiexieni-sunset.webp'
import xxSurf from '../assets/games/xiexieni-surf.webp'
import xxMirror from '../assets/games/xiexieni-mirror.webp'
import xxPampas from '../assets/games/xiexieni-pampas.webp'
import xxGlow from '../assets/games/xiexieni-glow.webp'
import xxShell from '../assets/games/xiexieni-shell.webp'
import xxMap from '../assets/games/xiexieni-map.webp'

export interface GameControl {
  keys: string
  action: string
}

export interface GameHighlight {
  title: string
  body: string
}

export interface GameGalleryItem {
  src: ImageMetadata
  label: string
  note: string
}

export interface GameEntry {
  slug: string
  order: string
  roman: string
  scheda: string
  name: string
  enName: string
  latinGloss: string
  genre: string
  tech: string
  tagline: string
  description: string
  facts: { value: string; label: string }[]
  tags: string[]
  playUrl: string
  detailUrl: string
  repoUrl: string | null
  repoNote: string
  platformNote: string
  originNote: string
  image: ImageMetadata
  portraitImage?: boolean
  imageAlt: string
  caption: string
  gallery: GameGalleryItem[]
  demo?: {
    src: string
    caption: string
    durationLabel: string
    chapters: { at: number; title: string }[]
  }
  video?: {
    src: string
    poster: string
    durationLabel: string
    caption: string
  }
  quickModes?: { label: string; note: string; href: string }[]
  highlights: GameHighlight[]
  controls: GameControl[]
}

export const games: GameEntry[] = [
  {
    slug: 'bird-cicada',
    order: '01',
    roman: 'I',
    scheda: 'LUDUS I',
    name: '飞鸟和蝉 · 算法破阵录',
    enName: 'Bird & Cicada',
    latinGloss: 'Avis et cicada — 算法与羽翼的五重境',
    genre: '国风 3D 跑酷 × Python 判题',
    tech: 'Three.js · Web Worker · Pyodide WebAssembly',
    tagline: '青羽负小满，飞度五重境；半程逢考官，落笔破 Python 之阵。',
    description:
      '这是一款把跑酷和算法考试焊在一起的游戏：操纵飞鸟「青羽」护着「小满」穿过青竹林、荷塘月色、稻田风车、萤火谷与瀑布天阶。跑过半程会遇到 15 位考官车轮挑战，跑道尽头就是真刀真枪的 Python 题面——代码在浏览器本地的 Pyodide（WebAssembly 版 CPython）里逐道断言运行，不靠任何远端判题服务器。',
    facts: [
      { value: '5 重境', label: '青竹林至瀑布天阶' },
      { value: '15 位考官', label: '车轮战与专属题面' },
      { value: '20 道题', label: '本地 Python 真跑判题' }
    ],
    tags: ['Python 判题', 'WebAssembly', '离线可判', '章节闯关', '无尽模式'],
    playUrl: '/play/bird-cicada/',
    detailUrl: '/games/bird-cicada/',
    repoUrl: null,
    repoNote: '私有源码仓 · 游戏完整本体已挂载本站',
    platformNote: '桌面 Chrome / Edge / Safari 体验最佳；支持键盘操作，手机横屏亦可游玩。首次判题前需预热约 9.7 MB 本地 Python 内核（文件随页面同站加载，预热完成后断网也能判题）。',
    originNote: '判题不是「对答案字符串」，而是 Web Worker 中真实的 CPython 解释器执行你的代码并逐道跑测试用例。答错不会扣血扣命，可以用锦囊查看提示，或使用「T」键让 AI 托管演示跑酷路线。',
    image: birdChase,
    imageAlt: '飞鸟和蝉实机画面：青羽在青竹林赛道上追逐护盾前进，右侧为角色与飞鸟特写',
    caption: '实机画面 · 青竹林追逐战与护盾护行',
    video: {
      src: '/media/games/bird-cicada-promo.mp4',
      poster: '/media/games/bird-cicada-poster.jpg',
      durationLabel: '00:15',
      caption: '15 秒实机宣传片 · 追逐、振翅与 Python 破阵实录（带配乐）'
    },
    quickModes: [
      { label: '直入第一章开跑', note: '青竹林 · 跳过封面', href: '/play/bird-cicada/?chapter=0' },
      { label: '无尽飞歌模式', note: '五境轮换 · 15 Boss 车轮', href: '/play/bird-cicada/?mode=endless' },
      { label: 'AI 托管自动演示', note: '看它自己跑与破阵', href: '/play/bird-cicada/?auto=1' }
    ],
    gallery: [
      { src: birdTitle, label: 'Tab. A · 启程卷首', note: '五境选章与四种玩法入口' },
      { src: birdDuel, label: 'Tab. B · 考官对决', note: '五道朱印封印与题面台' },
      { src: birdAc, label: 'Tab. C · 全绿 AC', note: '五枚测试印全过的瞬间' },
      { src: birdKo, label: 'Tab. D · 蝉鸣镇魂', note: '破印后的破阵终结演出' },
      { src: birdFirefly, label: 'Tab. E · 萤火谷', note: '第四重境夜景跑酷' }
    ],
    highlights: [
      { title: '真解释器，不是正则比对', body: '判题跑在独立 Web Worker 里的 Pyodide 中，支持标准库常用能力。代码超时或写死循环不会卡死跑酷主线程。' },
      { title: '破印要有仪式感', body: '五道封印逐一验证，全过触发「五印全金」与「蝉鸣镇魂」KO 演出；未通过时给出具体测试用例反馈与锦囊提示。' },
      { title: '跑酷本身也够扎实', body: '三车道换道、跳跃、二段振翅、长按滑翔、下潜翻滚俱全；支持「无尽飞歌」无限轮换五境，以及「题库修炼」只刷题不赶路。' },
      { title: '离线友好的工程细节', body: 'Pyodide 与题目数据全部随游戏本体托管在同一站点下，不依赖第三方 CDN；首次预热后，网络断开依然能继续闯关。' }
    ],
    controls: [
      { keys: 'A / D 或 ← / →', action: '左右换道' },
      { keys: 'Space / W / ↑', action: '跳跃 · 空中再按二段振翅 · 按住滑翔' },
      { keys: 'S / ↓', action: '翻滚闪避 / 空中快速俯冲' },
      { keys: 'Ctrl + Enter', action: '在对决题面中提交代码（吟诵破印）' },
      { keys: 'T', action: '切换 AI 托管演示跑酷' },
      { keys: 'P / Esc', action: '暂停游戏 / 收起或展开题面' },
      { keys: 'M', action: '静音开关' }
    ]
  },
  {
    slug: 'toward-dusk',
    order: '02',
    roman: 'II',
    scheda: 'LUDUS II',
    name: '一路向晚',
    enName: 'Toward Dusk',
    latinGloss: 'Ad vesperum — 把天色跑向黄昏',
    genre: '3D 手绘吉卜力风无尽跑酷',
    tech: 'Three.js r162 · 手写 GLSL 笔触与天色 · 程序化世界流式生成',
    tagline: '拾光点亮沿途的灯，一盏灯把暮色往前推一刻，把草甸跑进晚霞里。',
    description:
      '一片没有一张外部贴图、没有一个模型文件的草甸山谷：风把草尖压低，远处风车慢慢转，从午后 15:00 起跑，沿着鸟居灯串与彩旗一路跑进金色时刻和蓝调灯海。手里攒够 5 点光经过石灯就会点亮它，每点亮一盏灯，时刻往前推进约 0.86 小时。第一次绊倒时草帽会被风吹走，约 8 秒后燕子会把草帽送回来；路口还能在岔路左右转弯。',
    facts: [
      { value: '0 张', label: '外部贴图与模型文件' },
      { value: '+0.86 h', label: '每点亮一盏灯推进时刻' },
      { value: '46–72 m', label: '石灯串沿路间隔' }
    ],
    tags: ['Three.js', 'GLSL 着色器', '纯代码世界', '昼暮流转', '触屏与手柄'],
    playUrl: '/play/toward-dusk/',
    detailUrl: '/games/toward-dusk/',
    repoUrl: 'https://github.com/hhxpoint/toward-dusk',
    repoNote: '公开源码 · MIT 许可（本站挂载精修灯串暮色的 3D 升级版）',
    platformNote: '桌面键盘体验最佳；支持触屏滑动与游戏手柄（十字键/左摇杆换道转弯、A 跳、Start 暂停）。建议开启声音，风声与环境声同样由代码实时合成。',
    originNote: '人物、草甸、风车、鸟居灯串与天空全部由 Three.js 几何与手写 GLSL 实时生成；点击开始后浏览器才允许播放程序化环境音。存档只写入本机 localStorage。',
    image: dusk1,
    imageAlt: '一路向晚实机画面：戴草帽的女孩提着灯跑向挂满灯笼的朱色拱门，黄昏暖光铺满草甸',
    caption: '实机画面 · 18:10 金色时刻的灯串拱门',
    video: {
      src: '/media/games/toward-dusk-promo.mp4',
      poster: '/media/games/toward-dusk-poster.jpg',
      durationLabel: '00:15',
      caption: '15 秒实机宣传片 · 午后 15:00 起跑，掠过低栏滑翔，一路跑进蓝调灯海'
    },
    quickModes: [
      { label: '从午后 15:00 起跑', note: '完整昼夜推进 · AI 不介入', href: '/play/toward-dusk/' },
      { label: '自动演示一路向晚', note: '内置 Bot 托管跑酷', href: '/play/toward-dusk/?autoplay=1' },
      { label: '直接看 18:15 晚霞', note: '固定金晚霞时刻开跑', href: '/play/toward-dusk/?autoplay=1&hour=18.25' }
    ],
    gallery: [
      { src: dusk1, label: 'Tab. A · 金色灯拱', note: '18:10 金色时刻穿过挂满灯笼的朱色灯拱' },
      { src: dusk2, label: 'Tab. B · 蓝调灯海', note: '19:30 蓝调时分，头顶成排暖灯亮起' },
      { src: duskAfternoon, label: 'Tab. C · 午后起跑', note: '午后时分的彩旗朱拱长道、路边花带与提灯背影' }
    ],
    highlights: [
      { title: '光就是时钟', body: '拾取沿途漂浮的光点攒进提灯（最多携带 40 点），身上够 5 点光经过石灯便自动点亮；每盏灯把目标时刻推后 0.86 小时，天空色温、云影与长影按真实插值连续过渡。' },
      { title: '灯串、墨线与笔触天光', body: '精修版加入朱色鸟居灯拱、成排暖灯笼与彩旗，配合手绘感顶点摆动草海与多段天色预设，从青绿午后一路烧到金橘晚霞再沉入蓝调。' },
      { title: '道具与摔倒的余温', body: '路上有滑翔（6 秒）、磁力吸光（10 秒）、护盾（30 秒）与顺风加速（5 秒）四种力量；首次碰撞不立刻终结，草帽飞走后约 8 秒由燕子衔回。' },
      { title: '三岔路口与全端操控', body: '除三车道换道、跳跃、滑铲外，跑道会在岔路口分叉，提前左右输入即可拐进新路段；键盘、触屏滑动与手柄全部可用。' }
    ],
    controls: [
      { keys: '← / → 或 A / D', action: '左右换道 · 岔路口左右转弯' },
      { keys: '↑ / W / Space', action: '跳跃（可取消滑铲）' },
      { keys: '↓ / S / Shift', action: '低身滑行穿过低障碍' },
      { keys: 'P / Esc', action: '暂停或继续旅程' },
      { keys: 'Enter', action: '确认开始 / 再跑一次' },
      { keys: 'M', action: '静音开关' },
      { keys: '触屏四向滑动', action: '对应跳跃、下滑、换道与转弯' }
    ]
  },
  {
    slug: 'pelican-back-on-the-road',
    order: '03',
    roman: 'III',
    scheda: 'LUDUS III',
    name: '鹈鹕再上路',
    enName: 'The Pelican — Back on the Road',
    latinGloss: 'In via maritima — 海岸公路上的顺风骑行',
    genre: 'Three.js 3D 海岸街机跑酷',
    tech: 'Three.js · 手写 GLSL 海水与巨浪 · 程序化几何与 Canvas 贴图 · Web Audio',
    tagline: '骑上红色单车，从晴空海岸一路追进蓝调渔火。',
    description:
      '戴飞行镜的鹈鹕蹬上红色单车，沿着铺满青海波圆章的海岸大道穿过「乘风逐浪」金字拱门、灯串彩旗与条纹小推车。吃鱼群把连击推到 ×8，集齐「乘·风·逐·浪」四字掀起 7.4 秒金色狂潮；踩冲浪跳台腾空展翼滑翔，甩开身后环抱赛道的竖丝巨浪水墙，穿过晴空海岸、午后白帆、橘子晚霞与蓝调渔火四片海域。原手绘 2D 版完整保留在 classic 路径下，两边双向一键切换。',
    facts: [
      { value: '4 海域', label: '每 560 米循环换景' },
      { value: '7.4 秒', label: '四字狂潮 · 1.28 倍速无敌' },
      { value: '3 心之羽', label: '三颗心抵挡失误' }
    ],
    tags: ['Three.js 3D', '手写 GLSL', '四字狂潮', '巨浪走廊', '3D / 2D 双版'],
    playUrl: '/play/pelican-back-on-the-road/',
    detailUrl: '/games/pelican-back-on-the-road/',
    repoUrl: 'https://github.com/hhxpoint/pelican-back-on-the-road',
    repoNote: '公开源码仓为原手绘 2D 版 · 本站同时挂载 3D 升级版与经典 2D 双本体',
    platformNote: '按横向街机视野设计：手机竖屏会提示横屏（ROTATE TO RIDE），转横屏或桌面浏览器游玩视野最佳。支持封面选海域、内置自动驾驶演示与键盘随时接管。',
    originNote: '3D 版路面青海波圆章、四字招牌、灯笼推车与竖丝海浪全部由代码程序化生成，无外部图片与模型文件。原版手绘 2D 完整保留在 /play/pelican-back-on-the-road/classic/，其 Service Worker 作用域严格限定在 classic/ 内，不影响新版与其他页面。',
    image: pelican1,
    imageAlt: '鹈鹕再上路 3D 实机画面：鹈鹕骑红色单车行驶在铺满青海波圆章的海岸大道上，两侧是碧海、棕榈与灯串拱门',
    caption: '3D 实机画面 · 晴空海岸的青海波圆章大道与灯笼拱门',
    video: {
      src: '/media/games/pelican-promo.mp4',
      poster: '/media/games/pelican-poster.jpg',
      durationLabel: '00:15',
      caption: '15 秒实机宣传片 · 四海域轮转、四字金色狂潮、展翼滑翔与巨浪走廊追击'
    },
    quickModes: [
      { label: '自动演示开骑', note: 'AI 骑行路线 · 按键即接管', href: '/play/pelican-back-on-the-road/?auto=1' },
      { label: '蓝调渔火直达', note: '第 IV 海域 · 灯塔光束与渔火', href: '/play/pelican-back-on-the-road/?zone=3&auto=1' },
      { label: '经典手绘 2D 版', note: '原水粉海岸 · 支持返回 3D', href: '/play/pelican-back-on-the-road/classic/' }
    ],
    gallery: [
      { src: pelican1, label: 'Tab. A · 晴空海岸大道', note: '正圆青海波扇纹地章、奶油点链车道与灯串拱门' },
      { src: pelican2, label: 'Tab. B · 四字狂潮', note: '集齐「乘·风·逐·浪」，7.4 秒金色狂潮提速撞碎障碍' },
      { src: pelicanSurge, label: 'Tab. C · 巨浪走廊', note: '风暴巨浪从两侧环抱赛道，绿松石竖丝水墙与白沫推进' },
      { src: pelicanHarbor, label: 'Tab. D · 蓝调渔火', note: '第 IV 海域蓝调：暖黄灯笼与彩旗亮起，海面白帆化作剪影' }
    ],
    highlights: [
      { title: '借壳级的水道式巨浪', body: '巨浪不是身后一块看不见的背景板，而是横向包夹赛道的绿松石水墙：竖向奔涌水丝、底部白沫水雾与窄厚白色浪唇口都在追焦镜头两侧，只有跑得快、不断线才不会被潮水吞掉。' },
      { title: '四字「乘风逐浪」狂潮', body: '沿路每隔 62 米出现字牌，集齐四字开启 7.4 秒金色狂潮（速度 ×1.28、撞碎障碍得分）；吃鱼与连收维持 3.4 秒连击窗口，倍率最高叠到 ×8。' },
      { title: '会飞的单车与冲浪跳台', body: '起跳后二段振翅补升力，按住跳跃展翼滑翔（低重力缓降），踩冲浪板坡道弹上高空进入保底 1.25 秒翱翔；还有泡泡护盾与大闸蟹弹跳等街机机关。' },
      { title: '3D 与手绘 2D 双本体', body: '想看水粉 gouache 色块与 3/4 拍代码华尔兹，点封面「经典手绘 2D 版」即可进入原版；2D 页左上角也有回跳 3D 的固定入口。' }
    ],
    controls: [
      { keys: 'A / D 或 ← / →', action: '左右换道（三车道）' },
      { keys: 'Space / W / ↑', action: '跳跃 · 空中再按二段振翅 · 按住展翼滑翔（松开收翼）' },
      { keys: 'S / ↓', action: '地面低伏滑行 0.64 秒 · 空中快速俯冲落地' },
      { keys: 'Enter', action: '封面开骑 / 结算后重开 / 暂停恢复' },
      { keys: 'P / Esc', action: '暂停或继续骑行' },
      { keys: 'M', action: '音乐与音效静音开关' },
      { keys: '触屏横滑 / 上滑 / 下滑 / 轻点', action: '换道 / 跳跃 / 滑行或俯冲 / 跳跃二段' }
    ]
  },
  {
    slug: 'petit-prince-starlight',
    order: '04',
    roman: 'IV',
    scheda: 'LUDUS IV',
    name: '小王子 · 星旅',
    enName: 'Le Petit Prince — Starlight',
    latinGloss: 'Puer et astrum — 在小小星球上慢慢走',
    genre: '3D 手绘电影感星球漫游（无失败）',
    tech: 'Three.js r170 + TypeScript · 自定义 GLSL 材质注入 · HalfFloat HDR 泛光 · Web Audio',
    tagline: '没有血条，没有倒计时；浇花、拔苗、点灯，顺路收集星忆。',
    description:
      '一颗重力指向球心的小行星 B-612：风压着八千多簇弧形草叶摇晃，五瓣小花与蝴蝶散落在玫瑰园四周，入夜后玻璃罩上的暖灯串、萤火虫与星座一起亮起来。给玫瑰浇三次水、拔掉猴面包树幼苗、清理火山，集齐四束星光后打开星图，去拜访点灯人、商人与国王的小星球，最后带着星光回到玫瑰身边。狐狸会一路跟着你，随时可按 P 把眼前的风景存成明信片。',
    facts: [
      { value: '0 失败', label: '无血条无倒计时' },
      { value: '4 颗星球', label: 'B-612 与三颗访客星球' },
      { value: '6 分钟', label: 'B-612 昼夜自转一周' }
    ],
    tags: ['开放小星球', '球形重力', 'HDR 泛光与晚霞', '故事收集', '本地存档'],
    playUrl: '/play/petit-prince-starlight/',
    detailUrl: '/games/petit-prince-starlight/',
    repoUrl: 'https://github.com/hhxpoint/petit-prince-starlight',
    repoNote: '公开源码 · 可直接查看与二次创作（本站挂载精修 3D 渲染升级版）',
    platformNote: '漫游与镜头转动用鼠标键盘最顺手（支持 Shift 奔跑、滚轮拉近拉远）；触屏设备提供虚拟摇杆与跳跃/互动按钮。点击「开始旅程」后配乐才会响起；公开链接不会清空已有存档。',
    originNote: '精修版加入实例化弧形草叶与花簇、蝴蝶群、GLSL 风摆与暖色轮廓光、HDR 泛光与速度径向模糊，并合并静态网格把绘制调用控制在约 130–206 次。技术栈升级为 TypeScript + Vite 构建，存档仍在浏览器本地。',
    image: prince1,
    imageAlt: '小王子星旅 3D 实机画面：小王子站在开满鲜花与暖灯的 B-612 小星球上，远处是红火山与奶油色积云',
    caption: '实机画面 · 黄昏时分的 B-612 玫瑰园与玻璃灯罩',
    video: {
      src: '/media/games/petit-prince-promo.mp4',
      poster: '/media/games/petit-prince-poster.jpg',
      durationLabel: '00:15',
      caption: '15 秒实机宣传片 · 卷首星球、B-612 黄昏花田、星夜萤火与点灯人星球'
    },
    quickModes: [
      { label: '直达游玩不经过封面', note: '从 B-612 当前进度醒来', href: '/play/petit-prince-starlight/?play=1' },
      { label: '点灯人星球探访', note: 'B-329 · 听一分钟一次日出的规矩', href: '/play/petit-prince-starlight/?planet=lamplighter&play=1' }
    ],
    gallery: [
      { src: princeTitle, label: 'Tab. A · 卷首地平线', note: '卷首封面：小王子站在星球地平线顶端，奶油色积云与草坡环绕' },
      { src: prince1, label: 'Tab. B · 黄昏花田', note: '17:15 的玫瑰园，暖灯串、五瓣花与微风草浪' },
      { src: prince2, label: 'Tab. C · 星夜萤火', note: '21:17 的玫瑰园亮起灯串、萤火虫与线连星座' },
      { src: princeLamp, label: 'Tab. D · 点灯人的星球', note: 'B-329 入夜：长柄路灯亮起暖光，灯杆沿小径排开' }
    ],
    highlights: [
      { title: '真正的球形星球漫步', body: '不是平地上摆一个圆球模型，而是重力指向球心的环形地表——一直朝前走，会从另一边走回玫瑰园；镜头带临界阻尼弹簧与落地回弹。' },
      { title: '像绘本活起来的光影', body: '天空用蓝到杏子的渐变穹顶、多瓣手绘感积云与夜间专属星座；入夜后玫瑰罩挂起暖灯串、萤火光点浮起，HDR 泛光让灯光柔和散开而不糊成一片。' },
      { title: '四段星忆回玫瑰身边', body: '点灯人（B-329）、商人（B-328）、国王（B-325）各有自己的小星球与剧场；星光集齐后开启终章，狐狸与星忆进度全程保留。' },
      { title: '随身带一台小相机', body: '按 P 进入拍照模式把当前画面存成明信片；配乐用 Web Audio 实时弹奏和弦，随场景与星忆切换。' }
    ],
    controls: [
      { keys: 'W A S D / 方向键', action: '沿星球表面行走' },
      { keys: 'Shift', action: '按住奔跑' },
      { keys: '鼠标拖动 / 滚轮', action: '环顾视角 / 拉近拉远' },
      { keys: 'Space', action: '轻轻跳一下' },
      { keys: 'E / F', action: '浇水、点灯或与角色互动' },
      { keys: 'M / J', action: '星图（拜访星球）/ 旅途手账' },
      { keys: 'P', action: '拍照明信片模式' },
      { keys: 'Esc', action: '帮助说明 / 暂停' }
    ]
  },
  {
    slug: 'tanghulu-adventure',
    order: '05',
    roman: 'V',
    scheda: 'LUDUS V',
    name: '糖葫芦历险记',
    enName: 'Tanghulu Adventure',
    latinGloss: 'Crataegus dulcis — 晨雾里慢慢跑',
    genre: '治愈系三车道竖屏跑酷',
    tech: 'Canvas 2D · 同源小游戏代码 + 浏览器兼容壳',
    tagline: '一串小糖葫芦，在晨雾暖阳里一颗一颗接住糖球。',
    description:
      '晨雾还没散，远山罩着一层淡淡的青灰色，一串戴围巾的小糖葫芦在三条路上往前跑。糖球每凑够五颗，串身就长出一颗（从 4 颗长到最多 8 颗）；连击越稳分越高，每跑满五十米还有里程碑入账。糖衣护盾最多叠三层，摔倒也有软软的缓冲。',
    facts: [
      { value: '4 → 8 颗', label: '糖球攒五颗串长 +1' },
      { value: '3 层护盾', label: '糖衣护体更从容' },
      { value: '60 Hz', label: '固定步长物理推进' }
    ],
    tags: ['竖屏跑酷', '微信小游戏同源', 'Canvas 2D', '键鼠触屏皆可', '本地纪录'],
    playUrl: '/play/tanghulu-adventure/',
    detailUrl: '/games/tanghulu-adventure/',
    repoUrl: 'https://github.com/hhxpoint/tanghulu-adventure',
    repoNote: '公开源码 · v0.3.0 · MIT 许可',
    platformNote: '竖屏比例设计，在电脑上以居中画框运行，在手机上自动撑满竖屏。鼠标拖拽、手指滑动或直接按方向键都能操控。',
    originNote: '本项目原本是微信小游戏。站内试玩页不重新实现玩法，而是直接加载原仓库的 game.js 与 js/ 模块，外加一层浏览器 wx 兼容层（原生 requestAnimationFrame 实时时钟、localStorage 纪录存档、鼠标与 Pointer 转触摸事件），所以跑起来就是原作本身。',
    image: tanghulu1,
    imageAlt: '糖葫芦历险记实机画面：小糖葫芦在晨雾三车道右侧奔跑，前方有糖球与障碍物',
    caption: '站内实机运行画面 · 原生 Canvas 2D 同源代码试玩壳',
    portraitImage: true,
    gallery: [
      { src: tanghuluTitle, label: 'Tab. A · 卷首启程', note: '轻触任意处或按空格开始旅程' },
      { src: tanghulu2, label: 'Tab. B · 雾中连跳', note: '跳跃越过竹桩并拾取糖球' }
    ],
    highlights: [
      { title: '跑的是原作代码', body: '场景、小人、糖球、判定与结算全部来自仓库里的同一套 ES Module 源码，没有用动画假装在玩。' },
      { title: '越吃越长的一串', body: '每收集五颗糖球糖葫芦就增加一颗山楂（最多八颗），结算页把八槽串身一颗颗画出来。' },
      { title: '安静的手感细节', body: '含新手首次操作提示、三层糖衣护盾、连击倍率、50 米里程碑奖励，以及切到别的标签页自动暂停。' }
    ],
    controls: [
      { keys: '← / →', action: '左右换道（或在画面上左右滑动）' },
      { keys: '↑ / Space', action: '跳跃（或向上滑动）' },
      { keys: '↓', action: '下滑铲过障碍（或向下滑动）' },
      { keys: '鼠标点按 / 拖拽', action: '开始游戏、点按换道或拖拽滑动' },
      { keys: 'Esc', action: '暂停本局' }
    ]
  },
  {
    slug: 'nailong-adventure',
    order: '06',
    roman: 'VI',
    scheda: 'LUDUS VI',
    name: '奶龙历险记',
    enName: 'The Little Dragon’s Mail Run',
    latinGloss: 'Per tempora anni — 一封信，寄往四季的尽头',
    genre: '3D 成长跑酷',
    tech: 'Three.js · GLSL 天幕 · 程序化建模',
    tagline: '春天寄出一封信。等它抵达极光，送信的小龙也长大了。',
    description:
      '芽芽破壳时，头顶只有两片嫩叶。它系好橘色围巾，在风车转过第一圈时出发。邮路掠过白帆，沉入鲸的影子，再沿着被秋雨敲响的木桥爬上雪线。一路上，枝角渐长，小翅膀也张开了。跑完这 2,160 米，记得翻一翻邮包，看看六座驿站的花印还缺哪一枚。',
    facts: [
      { value: '6 章', label: '牧场、海岸、海底、雨林、高原、极光' },
      { value: '2,160 米', label: '一口气跑完，约 100 至 110 秒' },
      { value: '6 枚', label: '每站仅有一枚的金色花印' }
    ],
    tags: ['三车道', '二段跳', '四季天气', '花印收集', '自动观景'],
    playUrl: '/play/nailong-adventure/',
    detailUrl: '/games/nailong-adventure/',
    repoUrl: null,
    repoNote: '独立私有源码仓 · 可玩版本完整挂载本站',
    platformNote: '需要支持 WebGL 2 的浏览器。键盘、鼠标和触屏均可操作，手机横竖屏都能玩。切换标签页会自动暂停。',
    originNote: '薄荷色邮差龙「芽芽」及六地风景均为原创。角色由分层几何模型驱动，风车、鲸群、海上白帆、飘雪和极光在浏览器中实时绘制。观景模式沿用相同的物理和碰撞规则，不写入个人纪录。',
    demo: {
      src: '/media/games/nailong-demo.mp4',
      durationLabel: '00:30',
      caption: '四季邮路 · 实机剪辑与原创配乐',
      chapters: [
        { at: 0, title: '云朵牧场' },
        { at: 5.5, title: '潮汐海岸' },
        { at: 9.5, title: '深蓝海底' },
        { at: 13, title: '琥珀雨林' },
        { at: 18, title: '风起高原' },
        { at: 22, title: '极光天穹' }
      ]
    },
    image: nai0,
    imageAlt: '小龙芽芽站在春日牧场，橘色围巾飘向花丛，远处风车和热气球升起',
    caption: '实机图版 · 云朵牧场的第一封信',
    video: {
      src: '/media/games/nailong-promo.mp4',
      poster: '/media/games/nailong-poster.jpg',
      durationLabel: '00:15',
      caption: '15 秒实机短片 · 跟着芽芽越过雪线，去极光下投递最后一封信。'
    },
    quickModes: [
      { label: '直接起跑', note: '从云朵牧场出发，手动挑战六枚花印', href: '/play/nailong-adventure/?run=1' },
      { label: '跟着芽芽看风景', note: '自动跑完全程，按方向键或滑动即可接手', href: '/play/nailong-adventure/?auto=1' }
    ],
    gallery: [
      { src: nai0, label: 'Tab. A · 破壳', note: '嫩叶、枝角与橘色围巾，春日的第一位小邮差。' },
      { src: nai1, label: 'Tab. B · 牧场', note: '木栅、风车与热气球之间，星星铺成一条路。' },
      { src: nai2, label: 'Tab. C · 潮汐', note: '白帆越过灯塔，沙滩上留下了夏天。' },
      { src: nai3, label: 'Tab. D · 潜游', note: '气泡穿过珊瑚，鲸影游过头顶。' },
      { src: nai4, label: 'Tab. E · 秋雨', note: '木桥两侧，雨林的树冠渐渐染成琥珀色。' },
      { src: nai5, label: 'Tab. F · 越岭', note: '山口飘雪，灯火标出下一段邮路。' },
      { src: nai6, label: 'Tab. G · 归星', note: '极光在水晶之间垂落，最后一封信即将送达。' }
    ],
    highlights: [
      { title: '看着芽芽长大', body: '出发时还摇摇晃晃的小龙，渐渐背起邮包，枝角长高，翅膀舒展。跑到极光下，头顶多了一圈星光。' },
      { title: '星星是路标，也是分数', body: '星路绕开高箱，在矮栏前抬起。每连续捡到 8 颗星，倍率就升一级，最高 5 倍。遇见朝下的箭头，记得贴地滑行。' },
      { title: '四件小礼物', body: '泡泡挡一次碰撞，磁铁吸来邻道的星星，闪电让你穿过路障，甜桃补回一颗心。即使失误，风也会托住你，让每次出发都有终点。' }
    ],
    controls: [
      { keys: '← → / A D', action: '左右换道，或左右滑动绕过高箱' },
      { keys: '↑ / W / 空格', action: '跳跃；空中再按可二段跳，触屏轻点或上滑' },
      { keys: '↓ / S', action: '下滑穿过吊杆，空中按下可快速落地' },
      { keys: 'Esc / P', action: '暂停或继续' },
      { keys: 'M', action: '切换游戏音效' }
    ]
  },
  {
    slug: 'runner',
    order: '07',
    roman: 'VII',
    scheda: 'LUDUS VII',
    name: 'RUNNER · 疾影战线',
    enName: 'RUNNER',
    latinGloss: 'Cursus et porcelana — 瓷釉海港里的疾影与火线',
    genre: '3D 街机 FPS × 跨端联机',
    tech: 'Godot 4.8 · GDScript · WebGL2 / WebAssembly · ENet + WebSocket',
    tagline: '青花白瓷铺成海港，珊瑚朱划破火线：60Hz 物理帧里的滑铲、蹬墙跳与十二职业交火。',
    description:
      'RUNNER（疾影战线）是一款用 Godot 4.8 完整写出来的快节奏竞技场 FPS，也是图录里第一款从原生桌面工程原样导出 WebAssembly 的 3D 联机射击游戏。它的视觉不走军事写实路线，而是把青花瓷、钴蓝、珊瑚朱和白瓷釉色做成整套竞技场语言：五张地图、四种模式、12 个职业与 18 个武器条目（12 把主武器、5 把副武器加 1 把战术刀）全部由纯代码几何与程序化贴图搭建。本站挂载的就是与 v1.1.0 发行包逐字节一致的 Web 本体，点「立即进入游戏」后在主菜单选「本地离线开局」，不用装任何东西就能和 Bot 打满全场。',
    facts: [
      { value: '5 地图 · 4 模式', label: '海港 / 飞檐 / 中枢 / 赤沙 / 校准场' },
      { value: '12 职业 · 18 武器', label: '12 主武、5 副武与 1 把战术刀' },
      { value: '60Hz · 跨端联机', label: '固定物理帧 · WebSocket 同桌' }
    ],
    tags: ['Godot 4.8', 'WebAssembly', '联机 FPS', '滑铲连跳', '釉色工坊', '原创程序化美术'],
    playUrl: '/play/runner/',
    detailUrl: '/games/runner/',
    repoUrl: null,
    repoNote:
      '源码仓 hhxpoint/runner 与 GitHub Release v1.1.0 目前为私有（访客需仓库权限），因此本页不挂公开访客打不开的下载按钮。与发行版完全一致的 Web 可玩本体、海报与 85.7 秒演示视频均已托管在本站，可直接在线游玩与下载演示 MP4；Windows 便携包约 42 MB，解压双击 RUNNER.exe 即玩。',
    platformNote:
      '运行环境：推荐桌面端最新版 Chrome / Edge（需支持 WebGL2）。首次进入需加载约 37 MB 本体文件（index.wasm 32 MB + index.pck 6.9 MB，由 GitHub Pages 直接分发），加载完成后即可离线单人对 Bot 开局。浏览器端跨端联机走 WebSocket 7778 加入 Windows 桌面房主；由于公开站是 HTTPS，浏览器会拦截页面直连 ws:// 局域网地址的混合内容请求，所以跨端联机建议在本机用发行包自带 serve_web.py 通过 http://127.0.0.1:8080 打开 Web 版再连房主。按 Esc 释放鼠标后 Chrome 有约 1.2 秒安全冷却，稍候再点「继续疾跑」即可重新锁定视角。',
    originNote:
      '技术与净室说明：全部地图几何、建筑立面、程序化贴图、角色与枪械模型、界面与 HUD 均为代码原创，配乐与音效由仓库 tools/bake_audio.py 离线合成烘焙，未使用任何商业游戏资产。移动与射击分别由固定 60Hz 物理步长的 MovementSim / WeaponSim 驱动；联机采用房主权威命中判定、最长 0.35 秒历史回溯延迟补偿与「时钟门禁就绪后统一开表」。离线全量回归含 10 个场景 340 项断言，v1.1.0 发货包另经「双 Windows 便携端 + 真实 Chrome Web 端」三端同局 E2E 指纹比对通过。Web 导出关闭多线程（thread_support=false），普通静态托管无需 COOP/COEP 响应头。本站 Web 包与 Release v1.1.0 的 RUNNER-1.1.0-web.zip（SHA256 前缀 80a9d2a89029…）逐字节一致。',
    image: runnerHarborAds,
    imageAlt: 'RUNNER 青瓷海港第一人称机瞄实机：AR-4 雷鸣开镜点射，远处码头雪山与中式飞檐交错',
    caption: '实机画面 · 青瓷海港 AR-4「雷鸣」机瞄点射',
    video: {
      src: '/media/games/runner-showcase.mp4',
      poster: '/media/games/runner-poster.jpg',
      durationLabel: '01:25',
      caption: '85.7 秒 1080p60 完整实机演示 · 五图巡礼、跑酷交火、工坊武器库与冠军结算面板'
    },
    demo: {
      src: '/media/games/runner-showcase.mp4',
      caption: '85.7 秒完整实机演示（含原创配乐与音效）· 66.5s 起釉色工坊、76.5s 起冠军结算可直接拖进度条查看',
      durationLabel: '01:25',
      chapters: [
        { at: 0, title: '片头与五图' },
        { at: 23, title: 'AR-4 与火箭筒' },
        { at: 32, title: '跳台跑酷' },
        { at: 41, title: '开镜狙击' },
        { at: 50, title: 'SMG-7 冲点' },
        { at: 58.5, title: '枪王连升' }
      ]
    },
    gallery: [
      {
        src: runnerHarborAds,
        label: 'Tab. A · 海港机瞄点射',
        note: '青瓷海港 AR-4「雷鸣」机瞄点射：圆孔机瞄套住远处目标，弹道曳光、协助击杀提示与右侧实时击杀播报同屏出现。'
      },
      {
        src: runnerHarborAerial,
        label: 'Tab. B · 青瓷海港航拍',
        note: '青瓷海港全景：青花琉璃瓦、月洞门、宝塔喷泉、红白龙门吊、蓝绿集装箱与海面远山，空中飘着暖黄天灯。'
      },
      {
        src: runnerDuskScope,
        label: 'Tab. C · 飞檐开镜狙击',
        note: '暮色飞檐 SR-1「霜瞳」开镜：分划板正中套住屋顶目标，「爆头猎手 +50」「第一滴血 +25」勋章即时弹出。'
      },
      {
        src: runnerReactor,
        label: 'Tab. D · 釉核中枢',
        note: '室内主题图釉核中枢：深蓝穹顶环形灯带、中央多轨道发光核心装置与操作台，冷暖光对比强烈。'
      },
      {
        src: runnerDunes,
        label: 'Tab. E · 赤沙峡谷',
        note: '户外热区图赤沙峡谷：夯土城墙、仙人掌花池、椰影与浅水绿洲，石板地面带景德镇式青花纹样。'
      },
      {
        src: runnerGungame,
        label: 'Tab. F · 枪王晋级',
        note: 'Gun Game 连升现场：击杀自动换枪并弹出「晋级 Lv.11 · SR-1」横幅，右侧播报连续多把不同武器击杀。'
      },
      {
        src: runnerLab,
        label: 'Tab. G · 极简校准场',
        note: '练枪与对枪图极简校准场：白瓷蓝线工业厂房、20m/15m 距离标线与靶标箱，用于熟悉弹着与滑铲身位。'
      },
      {
        src: runnerWorkshop,
        label: 'Tab. H · 釉色工坊',
        note: '釉色工坊切换「朱漆映月」：左侧釉色卡列表、中央 3D 枪械实时换色预览、右侧主釉/辅釉/金属度参数。'
      },
      {
        src: runnerArsenal,
        label: 'Tab. I · 武器库',
        note: '武器库选中 DP-28「双蜂」：18 个武器条目完整列出，右侧展示伤害、射速、射程、机动与腰射稳定五项性能参数与推荐职业。'
      },
      {
        src: runnerResults,
        label: 'Tab. J · 冠军结算面板',
        note: '收官展示的冠军结算面板实拍：22 杀 0 死、K/D 22.00、命中率 57%、勋章墙、XP 与釉币升级奖励及八人成绩榜。'
      }
    ],
    highlights: [
      {
        title: '60Hz 移动模拟：滑铲、连跳、蹬墙跳与跳台',
        body: 'MovementSim 以固定 60Hz 步进驱动速度、落速、滑铲加速与空中控制，跳台直接把玩家高抛上屋顶。暮色飞檐一张图就能完成「地面跳台 → 飞檐屋脊越障 → 街面疾跑 → 中央主楼连跳」的完整跑酷链，MovementSim 与 WeaponSim 的结果都由确定性物理步验证。'
      },
      {
        title: '12 职业 × 18 武器条目，枪王 12 段晋级链',
        body: '从先锋突击、幽灵鹰眼、破门霰锋到幻影双枪、霜刃猎弩，12 个职业各配不同主副武器组合；18 个武器条目覆盖 AR-4 步枪、SR-1 狙击、SMG-7 冲锋枪、LMG-6/DP-28 机枪、SG-5 霰弹、RL-3 火箭筒、霜弩、电弧枪与随身战术刀。枪王模式 12 段武器链击杀自动晋级，被近战刀杀还会降级。'
      },
      {
        title: '四模式与五张纯代码原创地图',
        body: '自由死斗、团队死斗、据点争夺（热区定时轮转与占点读秒）与枪王晋级四种规则全部可带 Bot 离线玩。青瓷海港、暮色飞檐、釉核中枢、赤沙峡谷、极简校准场五张图在 v1.1.0 完成近景墙面/地面/立面细节与远景天际线精修，新增装饰零碰撞侵入。'
      },
      {
        title: '不只是打靶：勋章、播报、经济釉色与真实结算',
        body: '爆头、连杀、多杀与超远狙击都会触发勋章和连杀播报；右上角实时击杀信息流显示武器与爆头标。结算面板统计击杀/死亡/助攻/命中率与勋章墙，发放 XP 和釉币并触发等级成长；釉币可在釉色工坊解锁 10 款釉色配方，釉色只改外观不改数值。'
      },
      {
        title: '跨端联机：ENet、WebSocket 与回溯延迟补偿',
        body: '桌面 ↔ 桌面走 ENet（UDP 7777，局域网 UDP 7779 自动发现），桌面 ↔ 浏览器走 WebSocket（7778）。采用房主权威命中、输入预测/和解与最长 0.35s 历史回溯延迟补偿；所有玩家进图先进入时钟门禁就绪态，房主确认全员就绪后统一按墙钟开表，避免加载差造成的计时漂移。'
      },
      {
        title: '净室原创与可复现的质量门禁',
        body: '几何、贴图、着色器、音效与配乐全部原创生成，代码 clean-room 重写。仓库内置 10 场景 340 项离线断言回归、防穿墙穿地 fallsafe 检查，以及只解压发行包跑「两台独立 Windows 客户端 + 真实 Chrome Web 端」的三端 E2E 指纹一致性验收；Web 包为单线程 WebGL2 构建，托管零特殊响应头。'
      }
    ],
    controls: [
      { keys: 'W A S D / ↑↓←→', action: '移动（疾跑）' },
      { keys: 'Space', action: '跳跃 / 连跳 / 蹬墙跳' },
      { keys: 'Shift', action: '疾跑中滑铲' },
      { keys: 'C / Ctrl', action: '蹲伏' },
      { keys: '鼠标左键', action: '射击' },
      { keys: '鼠标右键', action: '开镜瞄准（ADS）' },
      { keys: 'R', action: '换弹' },
      { keys: '1 / 2 / 3', action: '切换主武器 / 副武器 / 战术刀槽位' },
      { keys: 'Q / 鼠标滚轮', action: '快速切枪 / 顺序切枪' },
      { keys: 'V', action: '近战挥刀' },
      { keys: 'F', action: '武器检视动作' },
      { keys: 'Tab', action: '按住查看实时计分板' },
      { keys: 'E / T', action: '交互 / 聊天' },
      { keys: 'Esc', action: '暂停菜单 / 释放鼠标（浏览器端）' }
    ]
  },
  {
    slug: 'xiexieni',
    order: '08',
    roman: 'VIII',
    scheda: 'LUDUS VIII',
    name: '蟹蟹你',
    enName: 'Xiexieni — Endless Coast Run',
    latinGloss: 'Gratia maris — 蟹蟹有你，看你能跑多远',
    genre: '3D 无尽海岸跑酷 · 看你能跑多远',
    tech: 'Three.js r160 · 程序化几何与 Canvas 贴图 · 自定义 GLSL 着色器注入 · Web Audio 实时合成',
    tagline: '无尽奔跑挑战最远里程：12 区海岸与海底交错换景，配全服里程榜与五站精选海岸关。',
    description:
      '「蟹蟹你」是一款主打无尽里程的 3D 海岸跑酷，名字取自「蟹蟹有你 / 谢谢你」的谐音。小螃蟹在无尽模式里不断向前奔跑，每 480 米在破浪浅滩、潮间镜沙、椰影金沙、金沙滩、冰晶峡、珊瑚街、夕照渔港、蓝眼泪海、水母星河、火山灶、龙宫城与夕阳码头 12 片景观之间循环换景；屏幕大字突出当前里程与个人最远纪录，微信小程序版还接入全服里程排行榜与本机 Top10 纪录。另有第 11 章五站精选海岸关（11-1「破浪上岸」到 11-5「蓝眼泪海」）从首页五枚胶囊直达，以及完整保留的 50 关闯关、海底 10 区与第 10 章鱼王 Boss。',
    facts: [
      { value: '12 区换景', label: '每 480 米切换海岸与海底奇境' },
      { value: '无尽里程榜', label: '个人最远里程排名 · 本地纪录兜底' },
      { value: '0 AI 贴图', label: '全程序化几何、Canvas 与 GLSL' }
    ],
    tags: ['寄居蟹跑酷', '无尽跑酷', 'Three.js', '里程排行', '潮间镜沙', '蓝眼泪海'],
    playUrl: '/play/xiexieni/',
    detailUrl: '/games/xiexieni/',
    repoUrl: 'https://github.com/hhxpoint/xiexieni',
    repoNote: '公开源码仓 hhxpoint/xiexieni · 独立改版维护，本站直接挂载完整可玩本体',
    platformNote:
      '桌面与手机现代浏览器均可直接运行（需支持 WebGL），另有微信小程序竖版分包与全服里程榜。桌面键盘转向、跳跃、滚动最顺手；手机端支持滑动换道、跳跃与滚动，竖屏可玩、横屏视野更宽。首次进入会先编译场景着色器约一两秒；最远里程、过关星星与解锁进度保存在浏览器本地 localStorage。支持 ?stage=11-1 至 ?stage=11-5 参数直达对应海岸站。',
    originNote:
      '许可与鸣谢：独立仓 hhxpoint/xiexieni 持续改版维护；内嵌 Three.js r160 遵循 MIT License，内嵌字体为 Chiron GoRound TC 子集，遵循 SIL Open Font License 1.1（fonts/OFL.txt），模型与贴图均为程序化生成。',
    image: xxSunset,
    imageAlt: '蟹蟹你实机画面：壶壳小螃蟹跑在 11-4 夕照渔港挂满暖灯串的木栈道上，两侧是落日橘紫天空与海浪',
    caption: '11-4 夕照渔港 · 暖灯串木栈道与落日橘紫海平线',
    video: {
      src: '/media/games/xiexieni-promo.mp4',
      poster: '/media/games/xiexieni-poster.jpg',
      durationLabel: '00:15',
      caption: '15 秒实机宣传片 · 潮间镜沙 → 夕照渔港 → 蓝眼泪海三段海岸硬切连跑，无黑场淡入'
    },
    quickModes: [
      { label: '11-1 破浪上岸 · 直接开跑', note: '跳过标题立即起跑 · 碎浪冲上沙滩', href: '/play/xiexieni/?stage=11-1' },
      { label: '潮间镜沙直达', note: '11-2 天空之镜湿沙与富珍珠路段', href: '/play/xiexieni/?stage=11-2' },
      { label: '蓝眼泪海直达', note: '11-5 夜光藻与蓝色发光脚印终章', href: '/play/xiexieni/?stage=11-5' }
    ],
    gallery: [
      {
        src: xxSunset,
        label: 'Tab. A · 夕照渔港灯串栈道',
        note: '主视觉图版：11-4 夕照渔港走在木栈道与加速带上，头顶暖黄灯串与远处渔港剪影浸在橘紫夕阳里。'
      },
      {
        src: xxSurf,
        label: 'Tab. B · 破浪上岸碎浪沙滩',
        note: '11-1 从浅滩冲上岸：青绿碎浪白沫贴岸推进，椰影、救生圈、冲浪板与青花瓷纹跑道一起铺开在晴空下。'
      },
      {
        src: xxMirror,
        label: 'Tab. C · 潮间镜沙天空倒影',
        note: '11-2 潮间镜沙（uMirror = 1.0）：湿沙像镜子一样映出天空与水光，卵石围边水洼与彩旗门沿路排开。'
      },
      {
        src: xxPampas,
        label: 'Tab. D · 椰影金沙芒草浪',
        note: '11-3 椰影金沙：成簇芒草穗带着顶点风摆（sway）在两侧吹成金色浪，配海玻璃、花簇与椰门。'
      },
      {
        src: xxGlow,
        label: 'Tab. E · 蓝眼泪海发光涟漪',
        note: '11-5 蓝眼泪海（uBio = 1.0）：深蓝夜海与青色发光浪线，落脚处绽开蓝色星点光环与发光晶珊瑚。'
      },
      {
        src: xxShell,
        label: 'Tab. F · 夜海换壳与「蟹蟹有你」字牌',
        note: '无尽跑酷中拾取「蟹」「蟹」「有」「你」字牌集满即可触发狂潮与珍珠奖励，顶着海螺壳在蓝眼泪海岸继续狂飙。',
      },
      {
        src: xxMap,
        label: 'Tab. G · 第 11 章海岸地图',
        note: '关卡地图最上方新增「11 蟹蟹你 · 海岸」五个节点，紧接在原第 10 章「夕阳码头」之上，原章节锁与进度不受影响。'
      }
    ],
    highlights: [
      {
        title: '无尽海岸 12 区循环池，每段都在换风景',
        body: 'CFG.ENDLESS 由 5 片海岸新景（索引 10–14）与 7 片特色海域交错组成 12 区循环池，CFG.ZONE_LEN = 480：每跑约 480 米平滑过渡天空、雾、海水色与路面生态并弹出景观名提示，每跑完一圈循环圈数 +1。HUD 大字展示当前里程与个人最远纪录，并实时给出当前景观与下一片景观进度。'
      },
      {
        title: '里程排行榜与五站海岸直达',
        body: '微信小程序版接入自建 couple-api 的 /crab 里程榜：按玩家个人历史最远里程排名、同里程先达成者靠前，提供全服榜与本机 Top10 双页签；登录失败降级公开榜单，断网时本地纪录照常落盘、结算不卡顿。五站海岸关（11-1..11-5）无需解锁前置关卡即可从首页胶囊直达。'
      },
      {
        title: '五片海岸生态，一套连续光影曲线',
        body: 'surf（破浪浅滩）→ tide（潮间镜沙）→ dune（椰影金沙）→ pier（夕照渔港）→ glow（蓝眼泪海）五个新 ZONES（索引 10–14）都有独立调色板、太阳方向、能见度与 Web Audio 实时合成配乐 Kit。uMirror 与 uBio 两个全局 uniform 随关卡平滑插值，离开海岸或回到海底旧景时平滑衰减归零，不会在旧关残留夜光。'
      },
      {
        title: '潮间镜沙：湿沙反射与卵石水洼',
        body: '在地面材质 GLSL 中注入 uMirror：以噪声纹理调制湿沙深色度并向天空色 uSkyB 混色，再配合镜面水洼与卵石围边模型，让整片潮间沙地变成天空的镜子。'
      },
      {
        title: '蓝眼泪海：会踩出发光脚印的夜海',
        body: 'uBio 同时驱动三处着色：沙面青色发光藻斑（totalEmissiveRadiance 叠加）、天空与月亮偏蓝冷调，以及沿赛道铺设的发光涟漪网格与随步伐扩散的星点脚印环（customProgramCacheKey: xx-footprints），远景还飘着 uBio 控制的浮游生物光点粒子。'
      },
      {
        title: '纯 Build 几何路与原作管线复用',
        body: '芒草穗、海玻璃、镜池、花簇、发光石、晶珊瑚等路边模型全部用原作 G.paint.Build 纯程序几何拼装，零 AI 位图。调用原作 L_.build / L_.scatter 时临时借用 z.profile（beach 或 dusk）并在 finally 恢复 savedId，兼容 origBuild 内部嵌套调用 scatter，原样复用原作潮汐、坡面与黄昏光影。'
      },
      {
        title: '关卡目标调校与七组真实浏览器 E2E',
        body: '五关长度 680 / 740 / 800 / 860 / 960 递增，第三颗星分别设为无伤过关、连击 ×5、擦身 4 次、发动狂潮 2 次、连击 ×6，全部经原作自动驾驶 BOT.tick 在纯模拟中实测三星可达。仓库 tests/e2e.mjs 覆盖七组 Puppeteer 测试（含原作 1-1 / 9-1 / 10-5 / 无尽 / 每日挑战回归与手机横竖屏），全程 0 浏览器报错。'
      }
    ],
    controls: [
      { keys: '← / → 或 A / D', action: '左右转向 / 换道（遇急弯提示牌按提示方向转）' },
      { keys: '↑ / W / Space', action: '跳跃（标题画面按 Enter / Space / ↑ 开始）' },
      { keys: '↓ / S', action: '滚壳低身滚动（钻过障碍与收集低位珍珠）' },
      { keys: 'P / Esc', action: '暂停或继续' },
      { keys: 'M', action: '切换静音' },
      { keys: '触屏左右滑 / 上滑 / 下滑', action: '左右转向 / 跳跃 / 滚动' }
    ]
  }
]

export const gamesCount = games.length
