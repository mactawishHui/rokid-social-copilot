// Zero-dependency <5ms Instant Bridge-Opener Engine with 411-syllable ICU Pinyin
// fuzzy matching for Rokid Glasses HUD.
//
// Why this exists: Cloud LLMs need 1.2s–2.8s to stream a personalized reply.
// In live interviews, negotiations, or dinners, 2 seconds of silent staring
// breaks natural eye contact. This local module matches opponent trap patterns
// — even when ASR produces homophone errors (e.g. "期望新姿" -> "期望薪资",
// "报假太高" -> "报价太高", "结昏" -> "结婚") — and flashes an immediate spoken
// bridge opener ([缓冲]) in <5ms while the streaming LLM builds [稳] and [巧].

// Exact 411 Mandarin syllable ICU collation minimum anchor characters
// (verified against Intl.Collator('zh-Hans-CN-u-co-pinyin')).
const RAW_ANCHORS =
  '吖:a,哎:ai,安:an,肮:ang,凹:ao,丷:ba,挀:bai,扳:ban,邦:bang,勹:bao,卑:bei,奔:ben,伻:beng,屄:bi,边:bian,灬:biao,憋:bie,汃:bin,冫:bing,癶:bo,峬:bu,嚓:ca,偲:cai,参:can,仓:cang,撡:cao,冊:ce,嵾:cen,曽:ceng,叉:cha,芆:chai,辿:chan,伥:chang,抄:chao,车:che,抻:chen,阷:cheng,吃:chi,充:chong,抽:chou,出:chu,歘:chua,揣:chuai,巛:chuan,刅:chuang,吹:chui,旾:chun,逴:chuo,呲:ci,匆:cong,凑:cou,粗:cu,汆:cuan,崔:cui,邨:cun,搓:cuo,咑:da,呆:dai,丹:dan,当:dang,刀:dao,嘚:de,扥:den,灯:deng,氐:di,嗲:dia,敁:dian,刁:diao,爹:die,丁:ding,丟:diu,东:dong,吺:dou,厾:du,耑:duan,垖:dui,吨:dun,多:duo,妸:e,诶:ei,奀:en,鞥:eng,儿:er,发:fa,帆:fan,匚:fang,飞:fei,分:fen,丰:feng,覅:fiao,仏:fo,紑:fou,夫:fu,旮:ga,侅:gai,甘:gan,冈:gang,皋:gao,戈:ge,给:gei,根:gen,刯:geng,工:gong,勾:gou,估:gu,瓜:gua,乖:guai,关:guan,光:guang,归:gui,丨:gun,呙:guo,哈:ha,咍:hai,佄:han,夯:hang,茠:hao,诃:he,黒:hei,拫:hen,亨:heng,噷:hm,叿:hong,齁:hou,乎:hu,花:hua,怀:huai,欢:huan,巟:huang,灰:hui,昏:hun,吙:huo,丌:ji,加:jia,戋:jian,江:jiang,艽:jiao,阶:jie,巾:jin,坕:jing,冂:jiong,丩:jiu,凥:ju,姢:juan,噘:jue,军:jun,咔:ka,开:kai,刊:kan,忼:kang,尻:kao,匼:ke,剋:kei,肎:ken,劥:keng,空:kong,抠:kou,扝:ku,夸:kua,蒯:kuai,宽:kuan,匡:kuang,亏:kui,坤:kun,扩:kuo,垃:la,来:lai,兰:lan,啷:lang,捞:lao,仂:le,勒:lei,崚:leng,哩:li,俩:lia,奁:lian,良:liang,撩:liao,毟:lie,拎:lin,伶:ling,溜:liu,囖:lo,龙:long,瞜:lou,噜:lu,娈:luan,掠:lue,抡:lun,啰:luo,呣:m,妈:ma,埋:mai,嫚:man,牤:mang,猫:mao,嚒:me,呅:mei,椚:men,擝:meng,咪:mi,宀:mian,喵:miao,乜:mie,民:min,名:ming,谬:miu,摸:mo,哞:mou,毪:mu,拏:na,腉:nai,囡:nan,囔:nang,孬:nao,疒:ne,娞:nei,恁:nen,能:neng,嗯:ng,妮:ni,拈:nian,娘:niang,鸟:niao,捏:nie,囜:nin,宁:ning,妞:niu,农:nong,羺:nou,奴:nu,奻:nuan,疟:nue,黁:nun,郍:nuo,喔:o,讴:ou,妑:pa,拍:pai,眅:pan,乓:pang,抛:pao,呸:pei,喷:pen,匉:peng,丕:pi,囨:pian,剽:piao,氕:pie,姘:pin,乒:ping,钋:po,剖:pou,仆:pu,七:qi,掐:qia,千:qian,呛:qiang,悄:qiao,苆:qie,亲:qin,靑:qing,卭:qiong,丘:qiu,区:qu,奍:quan,炔:que,夋:qun,呥:ran,穣:rang,娆:rao,惹:re,人:ren,扔:reng,日:ri,戎:rong,厹:rou,邚:ru,挼:rua,堧:ruan,婑:rui,瞤:run,捼:ruo,仨:sa,毢:sai,三:san,桒:sang,掻:sao,閪:se,森:sen,僧:seng,杀:sha,筛:shai,山:shan,伤:shang,弰:shao,奢:she,谁:shei,申:shen,升:sheng,尸:shi,収:shou,书:shu,刷:shua,衰:shuai,闩:shuan,双:shuang,脽:shui,吮:shun,说:shuo,厶:si,忪:song,凁:sou,苏:su,狻:suan,夊:sui,孙:sun,唆:suo,他:ta,囼:tai,坍:tan,汤:tang,夲:tao,忑:te,熥:teng,剔:ti,天:tian,旫:tiao,帖:tie,厅:ting,囲:tong,偷:tou,凸:tu,湍:tuan,推:tui,吞:tun,乇:tuo,屲:wa,歪:wai,弯:wan,尢:wang,危:wei,昷:wen,翁:weng,挝:wo,乌:wu,夕:xi,呷:xia,仙:xian,乡:xiang,灱:xiao,些:xie,心:xin,星:xing,凶:xiong,休:xiu,吁:xu,吅:xuan,削:xue,坃:xun,丫:ya,恹:yan,央:yang,幺:yao,倻:ye,一:yi,囙:yin,应:ying,哟:yo,佣:yong,优:you,込:yu,囦:yuan,曰:yue,晕:yun,帀:za,災:zai,兂:zan,匨:zang,傮:zao,则:ze,贼:zei,怎:zen,増:zeng,扎:zha,夈:zhai,枬:zhan,张:zhang,佋:zhao,蜇:zhe,贞:zhen,凧:zheng,之:zhi,中:zhong,州:zhou,朱:zhu,抓:zhua,跩:zhuai,专:zhuan,妆:zhuang,隹:zhui,宒:zhun,拙:zhuo,乲:zi,宗:zong,邹:zou,租:zu,钻:zuan,厜:zui,尊:zun,嘬:zuo';

const _collator = (() => {
  try {
    return new Intl.Collator('zh-Hans-CN-u-co-pinyin');
  } catch (_) {
    return null;
  }
})();

let _sortedAnchors = null;
const _charCache = new Map();

function getSortedAnchors() {
  if (_sortedAnchors) return _sortedAnchors;
  if (!_collator) {
    _sortedAnchors = [];
    return _sortedAnchors;
  }
  _sortedAnchors = RAW_ANCHORS.split(',').map((item) => {
    const idx = item.indexOf(':');
    return { ch: item.slice(0, idx), py: item.slice(idx + 1) };
  });
  return _sortedAnchors;
}

export function charToPinyin(ch) {
  if (!ch || ch < '\u4e00' || ch > '\u9fff') return '';
  if (_charCache.has(ch)) return _charCache.get(ch);
  const anchors = getSortedAnchors();
  if (!anchors.length) return '';
  let lo = 0;
  let hi = anchors.length - 1;
  let idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const cmp = _collator.compare(anchors[mid].ch, ch);
    if (cmp <= 0) {
      idx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  const py = idx >= 0 ? anchors[idx].py : '';
  _charCache.set(ch, py);
  return py;
}

// Normalize pinyin so common ASR confusions (zh/z, ch/c, sh/s, ing/in, eng/en, n/l) collapse cleanly.
export function normalizeSyllable(py) {
  if (!py) return '';
  return py
    .replace(/^zh/, 'z')
    .replace(/^ch/, 'c')
    .replace(/^sh/, 's')
    .replace(/^l/, 'n')
    .replace(/ing$/, 'in')
    .replace(/eng$/, 'en')
    .replace(/ang$/, 'an');
}

export function textToFuzzyPinyin(text) {
  const out = [];
  for (const ch of String(text || '')) {
    const py = charToPinyin(ch);
    if (py) out.push(normalizeSyllable(py));
  }
  return out.join(' ');
}

// Curated <5ms bridge-opener library per scene.
// Each entry matches either exact substrings OR fuzzy pinyin phrases (homophone-tolerant!).
const CUE_RULES = {
  interview: [
    {
      tag: '薪资压价',
      keywords: ['薪资', '期望', '工资', '待遇', '包', 'budget', 'salary', '太高'],
      pinyinPhrases: ['qi wang xin zi', 'xin zi tai gao', 'gong zi'],
      bridge: '这个数我是结合岗位产出算的，我可以拆下构成…',
      fallbackSafe: '期望是按业务增量定的，具体结构可谈',
      fallbackWitty: '您这边同档位绩效包大致在什么区间？',
    },
    {
      tag: '离职原因',
      keywords: ['离职', '为什么走', '干了一年', '跳槽', '呆得短', '不稳定'],
      pinyinPhrases: ['li zhi yuan yin', 'wei shen me zou', 'tiao cao'],
      bridge: '上一段收获很大，想换赛道主要是看重业务天花板…',
      fallbackSafe: '核心是找更能把经验沉淀成结果的新平台',
      fallbackWitty: '您觉得这个岗位半年内最需要解决什么？',
    },
    {
      tag: '空窗期',
      keywords: ['空窗', '没上班', 'gap', '休息', '这几个月'],
      pinyinPhrases: ['kong chuang qi', 'mei shang ban'],
      bridge: '这段时间我其实没闲着，专门做了复盘和项目沉淀…',
      fallbackSafe: '空窗期沉淀了作品集，状态反而更聚焦',
      fallbackWitty: '正好带了沉淀的方案，方便给您看一眼？',
    },
    {
      tag: '加班抗压',
      keywords: ['加班', '抗压', '996', '强度', '周末'],
      pinyinPhrases: ['jia ban', 'kang ya'],
      bridge: '关键节点赶交付我没问题，平时我更看重推进效率…',
      fallbackSafe: '关键版本全力顶，平时靠流程提效减内耗',
      fallbackWitty: '咱们团队上线高峰期一般怎么排节奏？',
    },
    {
      tag: '缺点短板',
      keywords: ['缺点', '不足', '短板', 'weakness', '最失败'],
      pinyinPhrases: ['que dian', 'duan ban', 'bu zu'],
      bridge: '坦白讲我以前有个习惯，后来已经用方法改过来了…',
      fallbackSafe: '以前太抠细节，现在先对齐目标再迭代',
      fallbackWitty: '这个岗位您最避讳哪种工作习惯？',
    },
    {
      tag: '反问环节',
      keywords: ['还有什么想问', '问我', 'any questions', '有什么问题'],
      pinyinPhrases: ['hai you shen me xiang wen'],
      bridge: '谢谢，我最关心的是入职前三个月的核心目标…',
      fallbackSafe: '想了解这个岗位前90天最看重哪项指标？',
      fallbackWitty: '团队里表现最出色的同事都有啥共性？',
    },
  ],
  negotiation: [
    {
      tag: '客户砍价',
      keywords: ['太贵', '便宜', '砍价', '别家', '打折', '少点', '预算不够', '一半价格'],
      pinyinPhrases: ['bao jia tai gui', 'bao jia', 'tai gui le', 'bie jia', 'yu suan bu gou'],
      bridge: '理解您控预算，价格其实和交付范围是强绑定的…',
      fallbackSafe: '预算有限我们可以先做核心一期，二期再扩',
      fallbackWitty: '您更看重先压首期投入，还是整体一次省心？',
    },
    {
      tag: '免费加需求',
      keywords: ['顺便', '加一个', '加点功能', '顺手', '很简单'],
      pinyinPhrases: ['shun bian jia', 'jia ge gong neng'],
      bridge: '这个点子挺好，我记下来单独评估下工时和排期…',
      fallbackSafe: '新需求单列变更单，不耽误主线按期上线',
      fallbackWitty: '您看是放二期迭代，还是置换掉原单里哪块？',
    },
    {
      tag: '催急工期',
      keywords: ['下周上线', '太慢', '抓紧', '来不及', '加急', '明天'],
      pinyinPhrases: ['xia zhou shang xian', 'tai man le', 'jia ji'],
      bridge: '时间紧我明白，我们先把必须上线的最小闭环圈出来…',
      fallbackSafe: '先保核心主流程下周上线，细节一周内补齐',
      fallbackWitty: '如果要全量加急，咱们需同步配下加急资源',
    },
    {
      tag: '付款账期',
      keywords: ['垫资', '账期', '尾款', '先做', '走流程'],
      pinyinPhrases: ['dian zi', 'zhang qi', 'wei kuan'],
      bridge: '大厂流程我都懂，按里程碑拆节点对双方都稳妥…',
      fallbackSafe: '按启动、验收两笔节点走，彼此都好对齐',
      fallbackWitty: '只要立项单能先落，排期我马上给您锁住',
    },
  ],
  relatives: [
    {
      tag: '问工资',
      keywords: ['挣多少', '工资', '年薪', '几万', '赚大钱', '月薪'],
      pinyinPhrases: ['zheng duo shao', 'na ji wan', 'gong zi', 'yue xin'],
      bridge: '哈哈哪有大钱呀，就是够在大城市踏实过日子…',
      fallbackSafe: '够吃够花还能攒点，关键干得开心踏实',
      fallbackWitty: '您看着给发个大红包，今年立马就宽裕了',
    },
    {
      tag: '催婚对象',
      keywords: ['结婚', '对象', '男朋友', '女朋友', '相亲', '年纪不小'],
      pinyinPhrases: ['jie hun', 'dui xiang', 'xiang qin'],
      bridge: '哈哈我也盼着呢，这种事宁缺毋滥急不得…',
      fallbackSafe: '缘分正在路上，有好消息一定第一个告诉您',
      fallbackWitty: '您眼光最毒，有靠谱的记得帮我把把关！',
    },
    {
      tag: '催买房',
      keywords: ['买房', '首付', '租房', '车'],
      pinyinPhrases: ['mai fang', 'shou fu'],
      bridge: '现在看房得多挑地段，不急着出手先多攒子弹…',
      fallbackSafe: '最近行情稳，先多看多比选个最合适的',
      fallbackWitty: '您买房最有经验，回头帮我参谋参谋地段',
    },
    {
      tag: '比别人家孩子',
      keywords: ['考公', '体制', '别人家', '人家', '表哥', '表姐'],
      pinyinPhrases: ['kao gong', 'ti zhi', 'bie ren jia'],
      bridge: '确实挺厉害的，每个人赛道不一样各有各的好…',
      fallbackSafe: '他们走得很稳，我这边技术路线也在涨',
      fallbackWitty: '哈哈有他们当榜样，咱家族人才济济呀',
    },
  ],
  dinner: [
    {
      tag: '劝酒挡酒',
      keywords: ['干了', '不喝', '面子', '白酒', '满上', '喝一杯', '养鱼'],
      pinyinPhrases: ['bu gei mian zi', 'gan le', 'bai jiu', 'he yi bei'],
      bridge: '哥您这话我接住了，心意全在里头，今天我真有硬原因…',
      fallbackSafe: '最近吃药/开车真不能破戒，以茶代酒先干三杯',
      fallbackWitty: '您酒量我哪敢硬碰，我先喝茶把您夸到位！',
    },
    {
      tag: '临时敬酒',
      keywords: ['说两句', '敬酒', '讲几句', '提一杯'],
      pinyinPhrases: ['shuo liang ju', 'jing jiu', 'ti yi bei'],
      bridge: '今天特别感谢各位照顾，借这杯敬大家一个顺字…',
      fallbackSafe: '感谢各位一年托举，祝咱们新一年顺风顺水',
      fallbackWitty: '千言万语全在杯里，祝大伙儿发财还不秃头！',
    },
    {
      tag: '领导画饼',
      keywords: ['期权', '明年', '格局', '锻炼', '以后', '看好你'],
      pinyinPhrases: ['qi quan', 'ge ju', 'kan hao ni'],
      bridge: '谢谢领导信任，能跟着打硬仗我确实学到很多…',
      fallbackSafe: '一定把眼前项目打漂亮，用结果接住您的信任',
      fallbackWitty: '那下季度目标定了我先冲，您多给点资源倾斜',
    },
  ],
  english: [
    {
      tag: 'Timeline Pushback',
      keywords: ['friday', 'slipping', 'delay', 'deadline', 'squeeze', 'urgent', 'asap'],
      pinyinPhrases: [],
      bridge: "Good call — let's align on scope so we hit the date cleanly...",
      fallbackSafe: 'We can ship core flow Friday if we defer polish.',
      fallbackWitty: 'Which item should we swap out to lock Friday?',
    },
    {
      tag: 'Need Time to Check',
      keywords: ['root cause', 'why', 'numbers', 'metric', 'detail', 'status'],
      pinyinPhrases: [],
      bridge: "Great question — here's the quick takeaway, I'll verify details...",
      fallbackSafe: 'Let me double-check the exact logs right after this.',
      fallbackWitty: 'Short answer is X; want the deep dive in Slack?',
    },
    {
      tag: 'Polite Disagreement',
      keywords: ['think we should', 'opinion', 'agree', 'approach', 'architecture'],
      pinyinPhrases: [],
      bridge: "I see the upside — one trade-off worth flagging is...",
      fallbackSafe: 'That works, though option B cuts our rollout risk.',
      fallbackWitty: 'Love the goal; can we test a lighter slice first?',
    },
  ],
  dating: [
    {
      tag: '平淡爱好接话',
      keywords: ['刷手机', '躺着', '没啥爱好', '宅', '看剧'],
      pinyinPhrases: ['shua shou ji', 'mei sha ai hao', 'tang zhe'],
      bridge: '哈哈其实下班能安心躺着充电，本身就超治愈的…',
      fallbackSafe: '上班够累了，周末宅着本来就最解压',
      fallbackWitty: '那你刷手机一般最容易停在哪类视频上？',
    },
    {
      tag: '聊工作压力',
      keywords: ['好累', '加班', '烦', '老板', '忙'],
      pinyinPhrases: ['hao lei', 'jia ban'],
      bridge: '听着都替你累，最近这阵子节奏确实挺折腾人的…',
      fallbackSafe: '辛苦了，今天出来吃顿好的正好缓一口气',
      fallbackWitty: '那今天咱聊点完全不带工作味的，点个甜品？',
    },
    {
      tag: '试探理想型',
      keywords: ['喜欢什么样', '理想型', '要求', '标准'],
      pinyinPhrases: ['li xiang xing', 'xi huan shen me yang'],
      bridge: '其实没啥条条框框，主要看聊起来是不是同频舒服…',
      fallbackSafe: '合得来、遇事能商量，相处轻松最重要',
      fallbackWitty: '像今天这样不冷场、能一块吐槽的就挺加分',
    },
  ],
};

const SCENE_DEFAULT_BRIDGE = {
  interview: {
    tag: '通用面试缓冲',
    bridge: '这个问题很关键，我结合自己做过的项目直接说…',
    fallbackSafe: '结合过往实战，核心做法是先定目标再拆解',
    fallbackWitty: '您这边更想听技术细节还是业务落地结果？',
  },
  negotiation: {
    tag: '通用谈判缓冲',
    bridge: '您的顾虑我完全理解，咱们拆成两块来看最清楚…',
    fallbackSafe: '咱们先把核心交付标准对齐，价格最好谈',
    fallbackWitty: '您目前最优先保的是预算、质量还是上线时间？',
  },
  relatives: {
    tag: '通用太极缓冲',
    bridge: '哈哈您还惦记着呢，最近一切都挺稳当顺心的…',
    fallbackSafe: '最近一切挺稳的，慢慢来不着急，谢谢您关心',
    fallbackWitty: '我这儿好着呢，倒是您最近气色看着真不错！',
  },
  dinner: {
    tag: '通用饭局缓冲',
    bridge: '哈哈您太客气了，今天能坐一桌本身就是缘分…',
    fallbackSafe: '感谢各位照顾，咱们边吃边聊开心最重要',
    fallbackWitty: '这话接得我都不好意思了，先敬您一杯茶！',
  },
  english: {
    tag: 'Quick Buy-Time',
    bridge: "That's a fair point — let me frame it briefly...",
    fallbackSafe: "Here's where we stand today, and next steps.",
    fallbackWitty: 'Want the 30-second summary or full breakdown?',
  },
  dating: {
    tag: '自然接话缓冲',
    bridge: '哈哈你这个角度挺有意思的，我刚也想到一个…',
    fallbackSafe: '确实是这样，听你聊起来挺轻松自然的',
    fallbackWitty: '展开说说呗，你平时遇到这事一般怎么选？',
  },
};

export function matchInstantCue(sceneId, utterance) {
  const t0 = typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
  const raw = String(utterance || '').trim();
  const lower = raw.toLowerCase();
  const rules = CUE_RULES[sceneId] || CUE_RULES.interview;

  let hit = null;
  let matchMode = 'default';

  // Pass 1: Fast direct substring match
  for (const rule of rules) {
    if (rule.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      hit = rule;
      matchMode = 'keyword';
      break;
    }
  }

  // Pass 2: Homophone-tolerant ICU Pinyin fuzzy match (handles ASR typos!)
  if (!hit && /[\u4e00-\u9fff]/.test(raw)) {
    const fuzzy = textToFuzzyPinyin(raw);
    if (fuzzy) {
      for (const rule of rules) {
        const phrases = rule.pinyinPhrases || [];
        if (
          phrases.some((phrase) => {
            const norm = phrase
              .split(/\s+/)
              .map(normalizeSyllable)
              .join(' ');
            return fuzzy.includes(norm);
          })
        ) {
          hit = rule;
          matchMode = 'pinyin-fuzzy';
          break;
        }
      }
    }
  }

  const chosen = hit || SCENE_DEFAULT_BRIDGE[sceneId] || SCENE_DEFAULT_BRIDGE.interview;
  const elapsedMs = Math.max(
    0.05,
    (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) - t0
  );

  return {
    tag: chosen.tag,
    bridge: chosen.bridge,
    fallbackSafe: chosen.fallbackSafe,
    fallbackWitty: chosen.fallbackWitty,
    matchMode,
    latencyMs: Number(elapsedMs.toFixed(2)),
  };
}
