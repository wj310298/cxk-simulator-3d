/* ===========================================================
   全民制作人：两年半模拟器 — 数据配置库 (Good-natured meme fun)
   =========================================================== */
window.CXK_DATA = {
  TOTAL_MONTHS: 30,

  INITIAL_STATE: {
    month: 1,
    vocal: 12,
    dance: 12,
    rap: 10,
    basketball: 15,
    stamina: 100,
    mood: 80,
    meme: 15,
    fame: 500,
    cash: 600,
    ownedItems: ['outfit_suspenders', 'ball_classic', 'mic_practice'],
    equipped: {
      outfit: 'outfit_suspenders',
      ball: 'ball_classic',
      mic: 'mic_practice',
      glasses: false,
      crown: false
    },
    seenEvents: [],
    stats: {
      trainVocal: 0,
      trainDance: 0,
      trainRap: 0,
      trainBball: 0,
      eatCount: 0,
      workCount: 0,
      viralCount: 0,
      liveCount: 0,
      swishBestCombo: 0,
      rhythmBestScore: 0,
      catchBestScore: 0,
      examsPassed: 0,
      eventsHandled: 0
    },
    runAchievements: []
  },

  ACTIONS: [
    {
      id: 'vocal',
      name: '声乐开麦',
      ico: '🎤',
      costText: '-16 体力',
      costType: 'normal',
      staminaCost: 16,
      gainText: '唱功++ · 粉丝+ · 微涨心态',
      accent: '#ff5d8f',
      pose: 'sing',
      light: ['#ff5d8f', '#ffd166'],
      quotes: [
        '这一段全开麦，气息必须稳如泰山！',
        '♪ 喔～再多唱一遍副歌，感觉来了！',
        '耳机里听到自己高音，好像还挺顶的！'
      ]
    },
    {
      id: 'dance',
      name: '舞蹈排练',
      ico: '💃',
      costText: '-18 体力',
      costType: 'normal',
      staminaCost: 18,
      gainText: '舞技++ · 粉丝+ · 燃脂出汗',
      accent: '#9b72ff',
      pose: 'dance',
      light: ['#9b72ff', '#2de2e6'],
      quotes: [
        '镜子前的背带裤都在跟着节奏晃！',
        '卡点！转身！抖肩！再来一遍！',
        '舞房空调坏了，但我跳出了舞台烟雾效果！'
      ]
    },
    {
      id: 'rap',
      name: '说唱打磨',
      ico: '🎧',
      costText: '-15 体力',
      costType: 'normal',
      staminaCost: 15,
      gainText: 'Rap++ · 梗值+ · 押韵爆棚',
      accent: '#2de2e6',
      pose: 'rap',
      light: ['#2de2e6', '#9b72ff'],
      quotes: [
        'Yo！双押三押，连夜写出新 Verse！',
        '这段 Flow 配上我的眼神杀，稳了！',
        'Check it out，背带裤也要唱最炸的词！'
      ]
    },
    {
      id: 'basketball',
      name: '铁山靠球训',
      ico: '🏀',
      costText: '-17 体力',
      costType: 'normal',
      staminaCost: 17,
      gainText: '球技++ · 梗值++ · 粉丝+',
      accent: '#ff8533',
      pose: 'basketball',
      light: ['#ff8533', '#ffd166'],
      quotes: [
        '胯下运球接指尖转球，手感火热！',
        '咣当……没事，这叫给篮筐测强度！',
        '再投进一记三分，我就去剪练习室花絮！'
      ]
    },
    {
      id: 'work',
      name: '商演通告',
      ico: '📺',
      costText: '-22 体力',
      costType: 'cost-hi',
      staminaCost: 22,
      gainText: '资金+++ · 粉丝++ · 略耗心态',
      accent: '#ffd166',
      pose: 'superstar',
      light: ['#ffd166', '#ff4d7d'],
      quotes: [
        '接通告赚经费，早日换上黄金冠军战衣！',
        '摄影师老师，记得把我的中分拍飘逸一点！',
        '商业演出也要全力以赴，感谢金主爸爸！'
      ]
    },
    {
      id: 'viral',
      name: '录梗短视频',
      ico: '🎬',
      costText: '-14 体力',
      costType: 'normal',
      staminaCost: 14,
      gainText: '粉丝+++ · 梗值++ · 心态波动',
      accent: '#ff4d7d',
      pose: 'dance',
      light: ['#ff4d7d', '#ff8533'],
      quotes: [
        '这条“运球卡点转场”发出去，明天稳上热搜！',
        '我官方自己玩梗，看谁还接得住！',
        '评论区已经开始刷队形了哈哈哈哈！'
      ]
    },
    {
      id: 'live',
      name: '直播互动',
      ico: '✨',
      costText: '-8 体力',
      costType: 'normal',
      staminaCost: 8,
      gainText: '粉丝+ · 资金+ · 心态++',
      accent: '#63d6ff',
      pose: 'idle',
      light: ['#2de2e6', '#ff99b8'],
      quotes: [
        '大家晚上好呀！今天不打铁，只和你们唠嗑！',
        '感谢榜一送来的大鸡腿，破费了破费了！',
        '看到你们的弹幕，我心态瞬间回满！'
      ]
    },
    {
      id: 'eat',
      name: '干饭歇息',
      ico: '🍗',
      costText: '+42 体力',
      costType: 'recover',
      staminaCost: 0,
      gainText: '体力大回 · 心态++ · 偶尔爆梗',
      accent: '#38e59d',
      pose: 'eat',
      light: ['#38e59d', '#ffd166'],
      quotes: [
        '练舞先干饭！这碗秘制黄焖鸡太香了！',
        '睡个好觉再起来卷，谁也别拦我午睡！',
        '碳水拉满，快乐翻倍，满血复活！'
      ]
    }
  ],

  SHOP_ITEMS: [
    {
      id: 'outfit_suspenders',
      slot: 'outfit',
      name: '经典黑白背带裤',
      ico: '👔',
      price: 0,
      desc: '梦开始的地方。自带初始亲和力加成（已拥有）。',
      buff: {},
      rare: false
    },
    {
      id: 'outfit_neon',
      slot: 'outfit',
      name: '霓虹舞台战衣',
      ico: '🧥',
      price: 900,
      desc: '唱跳/Rap 收益 +25%，粉丝获取 +20%！舞台换装。',
      buff: { skillMult: 0.25, fameMult: 0.2 },
      rare: true
    },
    {
      id: 'outfit_champion',
      slot: 'outfit',
      name: '黄金冠军球衣',
      ico: '🏆',
      price: 1600,
      desc: '球技收益 +40%，商演资金 +30%！尊贵换装。',
      buff: { bballMult: 0.4, cashMult: 0.3, fameMult: 0.25 },
      rare: true
    },
    {
      id: 'ball_neon',
      slot: 'ball',
      name: '荧光炫彩篮球',
      ico: '🔮',
      price: 650,
      desc: '球技训练 +30%，投篮小游戏得分 +15%！',
      buff: { bballMult: 0.3, mgBballBonus: 0.15 },
      rare: true
    },
    {
      id: 'mic_gold',
      slot: 'mic',
      name: '镀金全开麦',
      ico: '🎙️',
      price: 750,
      desc: '声乐与 Rap 收益 +30%，节拍舞台得分 +15%！',
      buff: { vocalMult: 0.3, rapMult: 0.3, mgRhythmBonus: 0.15 },
      rare: true
    },
    {
      id: 'acc_glasses',
      slot: 'glasses',
      name: '酷盖镭射墨镜',
      ico: '🕶️',
      price: 480,
      desc: '穿戴后 Rap +20%、出圈梗值波动更赚、颜值拉满！',
      buff: { rapMult: 0.2, memeResist: 0.15 },
      rare: false
    },
    {
      id: 'acc_crown',
      slot: 'crown',
      name: 'C 位星光王冠',
      ico: '👑',
      price: 1400,
      desc: '全属性训练 +15%，粉丝热度 +35%！终极排面。',
      buff: { skillMult: 0.15, fameMult: 0.35 },
      rare: true
    },
    {
      id: 'passive_wax',
      slot: 'passive',
      name: '定型发蜡终生卡',
      ico: '🧴',
      price: 550,
      desc: '中分永远不塌！每次心态损失减少 35%。',
      buff: { moodShield: 0.35 },
      rare: false
    },
    {
      id: 'passive_chicken',
      slot: 'passive',
      name: '黄焖鸡尊享黑卡',
      ico: '🍗',
      price: 500,
      desc: '干饭歇息额外 +18 体力、+10 心态，快乐加倍！',
      buff: { eatBonus: 18 },
      rare: false
    }
  ],

  EXAMS: [
    {
      month: 6,
      title: '第 6 月 · 初舞台评级考核',
      icon: '🎤',
      desc: '半年已过！全民制作人正在台下紧盯你的初舞台表现。准备好跟着节拍炸场了吗？',
      game: 'rhythm',
      difficulty: 'easy',
      rewardLabel: '声乐/舞蹈 + 粉丝暴涨'
    },
    {
      month: 12,
      title: '第 12 月 · 全网街球名场面赛',
      icon: '🏀',
      desc: '练满整整一年，节目组特别举办“全能艺人投篮大赛”！能否刷出空心连击，就看这一波！',
      game: 'basketball',
      difficulty: 'normal',
      rewardLabel: '球技 + 梗值 + 大额通告费'
    },
    {
      month: 18,
      title: '第 18 月 · 万人粉丝见面会',
      icon: '💗',
      desc: '人气飙升！台下飞来了满天爱心、音符与金鸡腿，也有几颗淘气番茄——灵活接宝别翻车！',
      game: 'catch',
      difficulty: 'normal',
      rewardLabel: '粉丝暴涨 + 心态回满'
    },
    {
      month: 24,
      title: '第 24 月 · 跨年晚会全开麦',
      icon: '🔥',
      desc: '已经练习整整两年！跨年直播现场全网瞩目，更高难度的节拍连击等你征服！',
      game: 'rhythm',
      difficulty: 'pro',
      rewardLabel: '全能飞跃 + 顶流热搜'
    },
    {
      month: 30,
      title: '第 30 月 · 两年半 C 位出道夜！',
      icon: '👑',
      desc: '练习时长终于达成两年半！最后一战，自由选择你最拿手的终极舞台，向断层 C 位发起冲刺！',
      game: 'choose',
      difficulty: 'pro',
      rewardLabel: '终极加冕 · 结算结局'
    }
  ],

  EVENTS: [
    {
      id: 'evt_intro_meme',
      icon: '🎥',
      tag: '名场面诞生',
      title: '自我介绍名场面',
      desc: '导演把镜头怼到你面前：“请用一句话让全国观众记住你！”',
      choices: [
        {
          label: '诚实答：“我练习时长两年半，喜欢唱跳 Rap 篮球”',
          hint: '梗值++ · 粉丝++',
          effect: { meme: 18, fame: 1800, mood: 8 },
          result: '弹幕瞬间刷爆！这一句自我介绍直接预定年度热梗！'
        },
        {
          label: '霸气放话：“C 位我预定了！”',
          hint: '粉丝+ · 心态考验',
          effect: { fame: 1200, rap: 8, mood: -4 },
          result: '剪辑师给你加了三秒慢动作特效，热血又上头！'
        },
        {
          label: '先微笑鞠躬，当场来段清唱',
          hint: '唱功++ · 路人缘+',
          effect: { vocal: 12, mood: 10, fame: 900 },
          result: '清亮高音惊艳全场，评论区全是“路转粉”！'
        }
      ]
    },
    {
      id: 'evt_suspenders',
      icon: '👔',
      tag: '穿搭热搜',
      title: '背带裤穿搭风波',
      desc: '造型师递来一套黑白撞色背带裤，搭配银灰中分发型，问你敢不敢上台。',
      choices: [
        {
          label: '“越简单越经典，就穿它上！”',
          hint: '梗值++ · 资金+',
          effect: { meme: 15, cash: 400, dance: 6 },
          result: '播出当晚背带裤同款卖断货，电商老板连夜给你寄锦旗！'
        },
        {
          label: '微调细节，加个酷帅墨镜搭配',
          hint: 'Rap+ · 粉丝+',
          effect: { rap: 8, fame: 1100, mood: 6 },
          result: '复古潮男味儿拿捏了，时尚博主纷纷出仿妆教程！'
        }
      ]
    },
    {
      id: 'evt_court_night',
      icon: '🏀',
      tag: '球场奇遇',
      title: '深夜篮球馆的空球场',
      desc: '凌晨一点路过球馆，灯还亮着，地上静静滚来一颗发亮的篮球。',
      choices: [
        {
          label: '练一百个胯下运球接急停跳投',
          hint: '球技+++ · 耗体力',
          effect: { basketball: 18, stamina: -12, fame: 600 },
          result: '肌肉记忆拉满，明天再也不怕被人调侃运球姿势了！'
        },
        {
          label: '架起手机拍一段“铁山靠花式转球”',
          hint: '梗值++ · 粉丝++',
          effect: { meme: 16, fame: 1700, basketball: 8 },
          result: '凌晨三点发出，早上起来播放量已经破百万！'
        }
      ]
    },
    {
      id: 'evt_remix_boom',
      icon: '🎛️',
      tag: '全网二创',
      title: '空耳神曲占领鬼畜区',
      desc: '你的舞台片段被 B 站 UP 主做成上百个鬼畜混剪，一夜之间全网都在刷梗！',
      choices: [
        {
          label: '大方回应：“玩梗开心就好，记得给我投币”',
          hint: '心态++ · 粉丝+++',
          effect: { mood: 16, fame: 2600, meme: 12 },
          result: '全网高呼“格局打开”！路人缘和热度双双起飞！'
        },
        {
          label: '自己连夜剪一个“官方鬼畜版”反杀',
          hint: 'Rap+ · 梗值+++ · 资金+',
          effect: { rap: 10, meme: 22, cash: 550, fame: 2000 },
          result: '走鬼畜区的路让鬼畜无路可走！你荣升镇站之宝！'
        },
        {
          label: '暂避风头，闭关埋头写新歌',
          hint: '唱功++ · 梗值-10',
          effect: { vocal: 16, rap: 10, meme: -10, mood: 4 },
          result: '沉下心打磨作品，几个月后用实力回应一切声音！'
        }
      ]
    },
    {
      id: 'evt_mic_mute',
      icon: '🎙️',
      tag: '突发事故',
      title: '晚会音响突然静音 2 秒！',
      desc: '万人直播现场，伴奏突然卡顿静音！导播间冷汗直流，全镜头都在拍你。',
      choices: [
        {
          label: '瞬间拉高音量，无伴奏清唱副歌',
          hint: '唱功检定 · 粉丝+++',
          check: { stat: 'vocal', threshold: 35 },
          pass: { fame: 3200, vocal: 12, mood: 14, text: '全开麦神级救场！热搜第一爆了一整夜！' },
          fail: { fame: 800, mood: -8, meme: 10, text: '高音稍微飘了半个音，但敢全开麦依然赢得掌声！' }
        },
        {
          label: '顺势递麦给台下观众大合唱',
          hint: '稳妥 · 心态+',
          effect: { mood: 12, fame: 1500, cash: 300 },
          result: '万人合唱声震全场，观众直呼“这氛围绝了”！'
        }
      ]
    },
    {
      id: 'evt_variety_tag',
      icon: '🏃',
      tag: '综艺邀约',
      title: '综艺撕名牌大混战',
      desc: '节目组邀请你做飞行嘉宾，对面站着 190cm 的力量型大哥朝你微笑。',
      choices: [
        {
          label: '施展极限舞步走位闪现',
          hint: '舞技检定 · 通告费++',
          check: { stat: 'dance', threshold: 32 },
          pass: { cash: 950, dance: 10, fame: 2000, text: '丝滑欧拉走位把大哥转晕了，节目收视率创新高！' },
          fail: { cash: 550, stamina: -10, meme: 8, text: '帅不过三秒滑了一跤，但综艺效果拉满！' }
        },
        {
          label: '发动嘴炮结盟：“哥，咱先去淘汰别人”',
          hint: '资金+ · 心态+',
          effect: { cash: 700, mood: 10, rap: 6 },
          result: '靠着高情商一路苟到决赛圈，顺手拿了笑点担当！'
        }
      ]
    },
    {
      id: 'evt_chicken_ad',
      icon: '🍗',
      tag: '商业代言',
      title: '神秘品牌天价邀约',
      desc: '三家品牌同时递来合同：一家炸鸡连锁、一家篮球鞋品牌、一家护发素。',
      choices: [
        {
          label: '签下炸鸡品牌！“两年半严选鲜嫩好味”',
          hint: '资金+++ · 梗值++ · 回体',
          effect: { cash: 1100, meme: 14, stamina: 15 },
          result: '全国门店排队打卡，还送你终身免费吃鸡券！'
        },
        {
          label: '签下篮球鞋品牌！拍摄扣篮广告',
          hint: '资金++ · 球技++ · 粉丝+',
          effect: { cash: 850, basketball: 14, fame: 1300 },
          result: '海报贴满街头球场，你离全能球王又近一步！'
        },
        {
          label: '签下护发素！主打“飘逸中分永不塌”',
          hint: '资金++ · 心态+++',
          effect: { cash: 800, mood: 18, fame: 1100 },
          result: '洗护广告拍出了电影大片质感，头发丝都在发光！'
        }
      ]
    },
    {
      id: 'evt_airport_fans',
      icon: '💡',
      tag: '粉丝应援',
      title: '机场的金色应援灯海',
      desc: '刚下飞机，看到粉丝们排得整整齐齐，举着发光手幅高喊你的名字。',
      choices: [
        {
          label: '温和比心并提醒大家注意安全、别挤',
          hint: '心态+++ · 粉丝++',
          effect: { mood: 18, fame: 1600 },
          result: '官方媒体转发点赞：“这才是优质偶像的示范！”'
        },
        {
          label: '顺便签几十张名片和“好好吃饭”小纸条',
          hint: '粉丝+++ · 略耗体力',
          effect: { fame: 2300, stamina: -8, mood: 10 },
          result: '粉丝在超话晒了一整周，幸福感溢出屏幕！'
        }
      ]
    },
    {
      id: 'evt_takeout_midnight',
      icon: '🥡',
      tag: '深夜宿舍',
      title: '外卖小哥送错的神奇夜宵',
      desc: '深夜练完舞，门口多了一盒豪华双拼黄焖鸡和一杯加满冰的蛋白粉奶茶。',
      choices: [
        {
          label: '炫完再说！补充能量明天继续卷',
          hint: '体力+++ · 心态+',
          effect: { stamina: 28, mood: 10 },
          result: '这口汤汁配米饭，直接治愈了一整天的疲惫！'
        },
        {
          label: '开个 15 分钟吃播和粉丝聊夜宵',
          hint: '粉丝+ · 资金+ · 体力+',
          effect: { stamina: 15, fame: 1200, cash: 320, meme: 6 },
          result: '深夜放毒成功，弹幕集体哭喊“点外卖了”！'
        }
      ]
    },
    {
      id: 'evt_fashion_week',
      icon: '📸',
      tag: '国际舞台',
      title: '米兰时装周头排看秀',
      desc: '国际大牌邀你头排看秀，外媒闪光灯咔嚓不断，造型师问你走哪条风格路线。',
      choices: [
        {
          label: '极简先锋黑西装 + 利落银发中分',
          hint: '粉丝+++ · 资金++',
          effect: { fame: 2400, cash: 700, mood: 8 },
          result: '生图直接登上多国时尚榜单，气场拉满！'
        },
        {
          label: '复古廓形背带套装致敬练习生初心',
          hint: '梗值++ · 粉丝++ · 心态+',
          effect: { meme: 15, fame: 2000, mood: 12, dance: 6 },
          result: '设计师大赞“有故事感”，复古风潮再度席卷全网！'
        }
      ]
    },
    {
      id: 'evt_hater_wave',
      icon: '🛡️',
      tag: '舆论风波',
      title: '评论区突袭小风波',
      desc: '几个营销号剪辑了你的失误片段带节奏，评论区突然吵得不可开交。',
      choices: [
        {
          label: '关掉手机练球去！用新舞台打脸',
          hint: '全技能+ · 梗值+ · 微损心态',
          effect: { vocal: 6, dance: 6, basketball: 8, mood: -6, meme: 6 },
          result: '把情绪转化为汗水，你的实力悄然进化了一大截！'
        },
        {
          label: '发一条幽默自嘲文案化解尴尬',
          hint: '心态++ · 粉丝++',
          effect: { mood: 12, fame: 1700, meme: 10 },
          result: '“下次投篮争取只碰一次框”，大家笑完纷纷熄火！'
        },
        {
          label: '请法务团队写一份严肃声明提醒边界',
          hint: '心态保护 · 耗资金',
          effect: { mood: 18, cash: -350, meme: -6 },
          result: '理性维权不吵架，评论区瞬间清爽多了！'
        }
      ]
    },
    {
      id: 'evt_new_single',
      icon: '💿',
      tag: '音乐企划',
      title: '筹备个人首张单曲',
      desc: '制作人问你：这首单曲想走什么路线，好在榜单上打响第一枪？',
      choices: [
        {
          label: '先锋电子舞曲《WAIT WAIT WAIT》',
          hint: '舞技++ · 粉丝++',
          effect: { dance: 14, fame: 2100, cash: 400 },
          result: '洗脑副歌席卷各大音乐节，全场跟着蹦到缺氧！'
        },
        {
          label: '抒情全开麦情歌',
          hint: '唱功++ · 心态++',
          effect: { vocal: 16, mood: 14, fame: 1500 },
          result: '深夜网抑云热评破 10 万，唱功彻底征服乐评人！'
        },
        {
          label: '融合篮球运球采样鼓点的实验 Hip-Hop',
          hint: 'Rap++ · 球技+ · 梗值++',
          effect: { rap: 14, basketball: 8, meme: 16, fame: 1900 },
          result: '“砰砰”运球声竟意外上头，年度最有创意编曲诞生！'
        }
      ]
    },
    {
      id: 'evt_mentor_check',
      icon: '📋',
      tag: '突击抽查',
      title: '导师深夜推门查练习室',
      desc: '刚放下麦克风歇了 30 秒，严厉的舞蹈导师突然推门：“再来一遍完整版！”',
      choices: [
        {
          label: '咬牙跳完高强度完整版！',
          hint: '唱跳++ · 耗体力',
          effect: { vocal: 8, dance: 12, stamina: -14, fame: 800 },
          result: '导师罕见地竖起大拇指：“这股狠劲，能成大事！”'
        },
        {
          label: '拉着导师一起加一段 freestyle 互动',
          hint: 'Rap+ · 心态++',
          effect: { rap: 10, mood: 12, meme: 8 },
          result: '严肃查房秒变大型开心蹦迪现场，花絮超甜！'
        }
      ]
    },
    {
      id: 'evt_allstar_game',
      icon: '🏅',
      tag: '跨界邀约',
      title: '全明星篮球名人赛邀请',
      desc: '主办方邀请你作为艺人队长出战名人赛，全场两万名球迷等着看你首秀！',
      choices: [
        {
          label: '狂练三天绝杀投篮，上场拼到底',
          hint: '球技检定 · 大额名气',
          check: { stat: 'basketball', threshold: 45 },
          pass: { fame: 3600, basketball: 16, cash: 900, mood: 16, text: '压哨三分空心入网！全场沸腾，热搜炸裂！' },
          fail: { fame: 1500, basketball: 10, meme: 12, text: '虽遗憾打铁两次，但抢下关键篮板赢下尊重！' }
        },
        {
          label: '主打快乐篮球，中场献上歌舞表演',
          hint: '稳赚粉丝+资金',
          effect: { fame: 2100, cash: 750, dance: 8, mood: 12 },
          result: '球场一秒变演唱会，观众直呼门票血赚！'
        }
      ]
    },
    {
      id: 'evt_festival_rain',
      icon: '🌧️',
      tag: '户外音乐节',
      title: '大雨突袭压轴舞台',
      desc: '轮到你压轴出场时突然下起大雨，工作人员问你要不要缩短演出。',
      choices: [
        {
          label: '“观众都没走，我也绝不退！”雨中热舞',
          hint: '粉丝+++ · 舞技++ · 耗体力',
          effect: { fame: 3000, dance: 14, stamina: -15, mood: 10 },
          result: '雨幕逆光中的背影封神！这一晚成为年度经典现场！'
        },
        {
          label: '撑透明伞温柔慢唱，提醒大家别着凉',
          hint: '唱功++ · 心态+++',
          effect: { vocal: 12, mood: 18, fame: 1900 },
          result: '像电影片段一样浪漫，粉丝感动得眼眶湿润！'
        }
      ]
    },
    {
      id: 'evt_gym_challenge',
      icon: '💪',
      tag: '体能拉练',
      title: '经纪人下达增肌军令状',
      desc: '为了撑住三小时演唱会全开麦唱跳，经纪人给你办了张魔鬼私教卡。',
      choices: [
        {
          label: '狠练核心与心肺耐力',
          hint: '体力大回 · 唱跳+',
          effect: { stamina: 26, vocal: 7, dance: 7 },
          result: '体能槽明显变厚，现在跑两圈还能飙高音！'
        },
        {
          label: '顺便把“铁山靠”练到力量满级',
          hint: '球技++ · 梗值+ · 体力+',
          effect: { basketball: 14, meme: 8, stamina: 12 },
          result: '健身教练看着你的发力角度陷入了沉思，然后点了个赞！'
        }
      ]
    },
    {
      id: 'evt_meme_museum',
      icon: '🖼️',
      tag: '奇奇怪怪',
      title: '粉丝自建“两年半快乐博物馆”',
      desc: '有才华的网友做了线上互动展，记录你一路以来的经典表情包和热血舞台。',
      choices: [
        {
          label: '亲自匿名留言：“谢谢你们陪我走过两年半”',
          hint: '心态+++ · 粉丝++',
          effect: { mood: 20, fame: 2000 },
          result: '结果还是被火眼金睛的网友认了出来，全场泪目又好笑！'
        },
        {
          label: '给最沙雕的二创作者送一张演唱会门票',
          hint: '梗值++ · 粉丝+++ · 略花钱',
          effect: { meme: 14, fame: 2500, cash: -200, mood: 12 },
          result: '全网高呼“这是什么神仙双向奔赴”！'
        }
      ]
    },
    {
      id: 'evt_cat_studio',
      icon: '🐱',
      tag: '治愈日常',
      title: '练习室溜进一只橘猫',
      desc: '不知哪来的圆滚滚橘猫蹲在音响上，歪头听你练了半小时歌。',
      choices: [
        {
          label: '给它拍段“听我唱歌打呼噜”视频',
          hint: '心态++ · 粉丝++',
          effect: { mood: 16, fame: 1700, vocal: 5 },
          result: '猫奴粉瞬间疯狂，点赞量突破历史新高！'
        },
        {
          label: '摸猫发呆休息一下午',
          hint: '体力+++ · 心态++',
          effect: { stamina: 24, mood: 14 },
          result: '被小猫咪治愈得一塌糊涂，焦虑清零！'
        }
      ]
    }
  ],

  DANMAKU: {
    vocal: ['全开麦有点东西！', '高音稳住！', '这嗓音耳朵怀孕了', '气息越来越扎实', '开口跪！！'],
    dance: ['这律动感绝了！', '卡点舒服到飞起', '背带裤都在摇摆！', '魔鬼步伐上线', 'C位台风拉满'],
    rap: ['双押三押！', 'Flow好丝滑', 'Yo！这段顶！', '歌词写得挺真实', '氛围燥起来了'],
    basketball: ['这运球动作似曾相识！', '铁山靠！', '空心好球！！', '打铁声隔屏听到了', '只因三分球！', '指尖转球有点帅'],
    work: ['金主爸爸慧眼识珠', '排面拉满了！', '冲冲冲赚战衣', '全场灯牌好亮'],
    viral: ['只因你太美！', '练习时长两年半！', '官方玩梗最为致命', '热搜预订第一！', 'Ctrl！'],
    live: ['晚上好呀！', '记得好好吃饭', '笑死我了哈哈', '给哥哥比心💗'],
    eat: ['黄焖鸡香迷糊了', '干饭人干饭魂', '碳水快乐！', '多吃点才有力气跳'],
    idle: ['全民制作人前来报到', '期待你的出道夜！', '两年半很快的加油', '这中分太经典了'],
    highMeme: ['小黑子露出鸡脚了吧', '你干嘛～哎哟～', '全网都在刷队形！', '鬼畜区新王登基！']
  },

  ACHIEVEMENTS: [
    { id: 'first_step', ico: '👟', name: '梦想启航', desc: '完成你的第 1 个月练习行程。' },
    { id: 'half_year', ico: '🎤', name: '初舞台亮相', desc: '成功通过第 6 月入门考核。' },
    { id: 'two_half', ico: '⏱️', name: '练习时长两年半', desc: '坚持完整走完 30 个月练习生涯！' },
    { id: 'vocal_god', ico: '🎵', name: '全开麦歌王', desc: '唱功达到 110 或以上。' },
    { id: 'dance_god', ico: '🕺', name: '魔鬼步伐', desc: '舞技达到 110 或以上。' },
    { id: 'rap_god', ico: '🎧', name: '押韵狂魔', desc: 'Rap 达到 100 或以上。' },
    { id: 'bball_god', ico: '🏀', name: '指尖转球大师', desc: '球技达到 120 或以上。' },
    { id: 'meme_lord', ico: '🔥', name: '镇站之宝', desc: '出圈梗值达到 95 或以上。' },
    { id: 'chicken_king', ico: '🍗', name: '干饭之王', desc: '一局内干饭歇息满 6 次。' },
    { id: 'fashion_icon', ico: '👑', name: '背带裤教父', desc: '拥有 6 件或以上造型屋装备。' },
    { id: 'combo_master', ico: '🎯', name: '空心连击王', desc: '投篮小游戏中达成 4 连中。' },
    { id: 'super_idol', ico: '🌟', name: '断层顶流', desc: '单局粉丝热度突破 35,000！' }
  ],

  ENDINGS: [
    {
      id: 'mental_break',
      rank: 'C',
      badge: '⚠️ 提前休整',
      title: '闭关修炼 · 心态重启',
      epilogue: '连续高强度的热搜与压力让你的心态终于见底。你果断发了一条“暂时闭关，好好生活”的动态，关掉手机去海边练球晒太阳。休整过后，下次两年半一定更强！'
    },
    {
      id: 'c_center',
      rank: 'S+',
      badge: '👑 终极传说结局',
      title: '断层 C 位 · 全民顶流',
      epilogue: '练习时长整整两年半！你在万人出道夜献上了全开麦、炸场舞步、犀利 Rap 和压哨花式转球的传奇舞台。票数断层第一，灯海照亮整个体育场——全民制作人永远记得这一夜！'
    },
    {
      id: 'bball_king',
      rank: 'S',
      badge: '🏀 跨界传奇结局',
      title: '全能球王 · 篮坛新星',
      epilogue: '原本只想练两手才艺，结果一不小心把球技卷成了联盟级别！出道夜当晚你不仅拿到高位，还收到了职业篮球表演赛邀请，从此歌坛少不了你，球场也有你的传说！'
    },
    {
      id: 'meme_deity',
      rank: 'S',
      badge: '🔥 全网顶流结局',
      title: '鬼畜区永恒之神',
      epilogue: '你的每一个转身、每一次运球、每一句自我介绍都成为了互联网永恒的快乐符号。你笑着与全网玩梗共舞，热度一路破表，成了真正意义上的“跨时代文化现象”！'
    },
    {
      id: 'music_maestro',
      rank: 'S',
      badge: '💿 实力派结局',
      title: '全开麦唱作天王',
      epilogue: '浮华褪去，你用扎实的唱功和极具辨识度的原创 Rap 赢得了挑剔乐评人的全体起立。演唱会场场秒罄，每一首主打歌都成了大合唱金曲！'
    },
    {
      id: 'dance_mentor',
      rank: 'A',
      badge: '💃 舞台王者结局',
      title: '魔鬼步伐 · 街舞导师',
      epilogue: '你的舞台控制力和卡点精度成为行业标杆，无数新人排着队想拜入你的舞房。下个夏天，坐在导师席上的你微笑着问选手：“你练习多久了？”'
    },
    {
      id: 'fashion_boss',
      rank: 'A',
      badge: '🛍️ 潮牌大亨结局',
      title: '背带裤时尚教父',
      epilogue: '你的造型品味征服了各大时装周！你创立了个人潮牌，把经典黑白背带裤卖成了全球爆款，财富自由又快乐自在！'
    },
    {
      id: 'chicken_boss',
      rank: 'B',
      badge: '🍗 治愈系隐藏结局',
      title: '快乐老板 · 两年半炸鸡店',
      epilogue: '虽然没能卷成断层顶流，但你收获了满格快乐和好胃口！你在练习室隔壁开了家“两年半秘制烤鸡店”，每天放着自己的老歌炸鸡配篮球，日子过得比谁都香！'
    }
  ]
};
