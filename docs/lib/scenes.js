// Six high-stakes social scenarios tailored for Rokid AR Glasses HUD.
// Each scene defines its prompt strategy, default mic capture mode,
// irrelevant-chatter filter default, and realistic sample trigger for preview.

export const SCENES = Object.freeze([
  {
    id: 'interview',
    code: 'INT',
    name: '求职面试反杀',
    shortName: '面试反杀',
    tagline: '薪资压价 / 空窗期 / 离职原因 / 压力追问',
    defaultMic: 'far-field',
    defaultIgnore: true,
    langHint: 'zh',
    promptRule:
      '场景：高压力求职面试。对方是面试官或HR，正在追问薪资、离职原因、项目难点、空窗期或压力测试。' +
      '[稳]给出专业沉稳、不卑不亢、有业务结果导向的直接口语回答；' +
      '[巧]给出高情商反客为主、把短板转优势或巧妙探底对方需求的反问/转折句。',
    sampleUtterance: '你目前期望薪资有点高，而且你上一份工作才干了一年多，怎么解释？',
  },
  {
    id: 'negotiation',
    code: 'NEG',
    name: '商务报价谈判',
    shortName: '商务谈判',
    tagline: '客户砍价 / 免费加需求 / 催工期 / 推责',
    defaultMic: 'far-field',
    defaultIgnore: true,
    langHint: 'zh',
    promptRule:
      '场景：商务报价、外包签约或跨部门资源谈判。对方在压价、加需求不加预算或催交期。' +
      '[稳]给出守住底线、用范围/质量/交付周期换价格的得体商务口语；' +
      '[巧]给出四两拨千斤、拆解方案锚定价值或把球踢回给对方做选择题的巧妙回应。',
    sampleUtterance: '你们这个报价太贵了，别家一半价格就能做，能不能再少四成而且下周先上线？',
  },
  {
    id: 'relatives',
    code: 'FAM',
    name: '亲戚灵魂拷问',
    shortName: '亲戚拷问',
    tagline: '工资多少 / 怎么还不结婚 / 买房没 / 比孩子',
    defaultMic: 'far-field',
    defaultIgnore: true,
    langHint: 'zh',
    promptRule:
      '场景：过年聚餐或家庭聚会，长辈亲戚追问工资、催婚、催生、买房或拿别人比较。' +
      '[稳]给出礼貌微笑、既不透底也不伤和气的太极挡箭牌口语；' +
      '[巧]给出带一点幽默自嘲、顺手把话题自然转移到对方身上夸两句的高情商接话。',
    sampleUtterance: '听说你在大城市挣大钱呢，一个月到底拿几万？今年过年怎么还不带对象回来？',
  },
  {
    id: 'dinner',
    code: 'TOA',
    name: '酒局饭局高情商',
    shortName: '饭局酒局',
    tagline: '优雅挡酒 / 临时敬酒词 / 领导画饼 / 救冷场',
    defaultMic: 'far-field',
    defaultIgnore: true,
    langHint: 'zh',
    promptRule:
      '场景：职场饭局、酒桌社交或客户答谢宴。涉及劝酒挡酒、即兴敬酒、领导画饼或冷场救场。' +
      '[稳]给出给足对方面子、体面落落大方的即兴口语；' +
      '[巧]给出幽默松弛、既守住原则（比如不喝）又让全场笑出声的巧妙接话。',
    sampleUtterance: '今天难得聚一起，这杯白酒你必须干了，不喝就是不给哥面子啊！',
  },
  {
    id: 'english',
    code: 'ENG',
    name: '外企英语急救',
    shortName: '英语急救',
    tagline: 'Standup / 英文追问 / 礼貌反驳 / Buy Time',
    defaultMic: 'far-field',
    defaultIgnore: true,
    langHint: 'en',
    promptRule:
      '场景：外企英文会议、Standup、技术评审或海外客户连线。无论对方说英文还是中英夹杂，' +
      '请直接输出地道、简短、口语化的英语短句（每条不超过14个英文单词），方便立刻张嘴念出。' +
      '[稳]给出清晰得体的职场英文直接回应；[巧]给出争取思考时间或优雅反推范围的地道英文句。',
    sampleUtterance: 'Why is the release slipping again? Can your team squeeze this into Friday?',
  },
  {
    id: 'dating',
    code: 'ICE',
    name: '相亲约会破冰',
    shortName: '约会破冰',
    tagline: '冷场接话 / 自然夸人 / 边界试探 / 幽默延续',
    defaultMic: 'far-field',
    defaultIgnore: true,
    langHint: 'zh',
    promptRule:
      '场景：初次相亲、约会或咖啡厅破冰聊天。避免油腻土味情话和查户口式提问。' +
      '[稳]给出真诚自然、让人舒服放松的顺接话题口语；' +
      '[巧]给出轻巧俏皮、能瞬间拉近距离并引发对方继续聊下去的开放式接话。',
    sampleUtterance: '平时周末我基本就在家躺着刷手机，好像也没啥特别厉害的爱好。',
  },
]);

export const DEFAULT_SCENE_ID = 'interview';

export function listScenes() {
  return SCENES;
}

export function getSceneById(id) {
  return SCENES.find((item) => item.id === id) || SCENES[0];
}
