/**
 * 低压电工实操实训纯逻辑模块（无 DOM，可独立单元测试）
 * 对照应急〔2025〕59 号《低压电工作业人员安全技术培训大纲和考核标准》实操四科目整理：
 *   科目一 安全用具使用（20%）、科目二 作业现场安全隐患排除（20%）、
 *   科目三 安全操作技术（40%）、科目四 作业现场应急处置（20%）。
 */

export const PRACTICAL_SUBJECTS = [
  {
    id: 's1',
    no: '科目一',
    icon: '🧰',
    title: '安全用具使用',
    weight: 20,
    short: '万用表 / 兆欧表 / 钳形表 + 安全工器具与标示牌',
    veto: ['带电测量电阻或绝缘电阻', '用不合格/超期工器具冒险作业', '验电器未先在有电处验证好坏'],
    tips: '操作前必说三句话：“检查外观完好、检查合格证/试验标签在有效期内、选择合适规格量程”。用后恢复挡位、清点归位。',
    mnemonic: '先看外观再校验，量程挡位选对号；测阻断电先放电，工器用完复位好。',
  },
  {
    id: 's2',
    no: '科目二',
    icon: '🔍',
    title: '作业现场安全隐患排除',
    weight: 20,
    short: '配电箱 / 照明插座 / 临时用电三类现场看图找隐患',
    veto: ['遗漏重大触电或短路直接隐患且未提出断电措施', '误判导致带电作业'],
    tips: '评分不只看你“点到”，还要看“说出危害 + 给出整改措施”。考场按“看外观 → 查保护接地 → 查漏保线路 → 查环境”顺序逐区扫描，既防漏项也防误报合规项。',
    mnemonic: '一闸多机控零线，火零反接 PE 断；铜丝代熔漏保旁，私拉乱接破皮线。',
  },
  {
    id: 's3',
    no: '科目三',
    icon: '⚙️',
    title: '安全操作技术',
    weight: 40,
    short: '电动机控制（权重最高）+ 电能表 / 互感器 / 导线连接 / 停送电 / 临时用电',
    veto: ['带电接线或带电改接线', '未做双重互锁导致正反转相间短路', '带负荷拉合刀闸 / 未验电挂接地线', '电流互感器二次开路'],
    tips: '接线遵循“先主后控、先串后并、从上到下从左到右”，线头剥线不伤芯、不露铜过长、一个端子不超过两根线。通电前口头申请考官同意，并用万用表电阻档预检控制回路阻值（排查短路）。',
    mnemonic: '主回路先走通，控制自锁记心中；正反转靠换相，双重互锁防相碰。',
  },
  {
    id: 's4',
    no: '科目四',
    icon: '🚑',
    title: '作业现场应急处置',
    weight: 20,
    short: '触电急救 / 心肺复苏 CPR / 灭火器选择与实操',
    veto: ['未切断电源直接用手拉拽触电者', '带电火灾用水或泡沫灭火器灭火'],
    tips: '应急处置重在顺序不能错：先断电保安全 → 判断意识呼吸 → 呼救打 120 → CPR（30:2）→ 电烧伤保护送医。灭火器实操念口诀“提、拔、握、压”，站上风方向。',
    mnemonic: '先断电源再施救，百到一百二压胸口；提把握压站上风，带电灭火禁水油。',
  },
];

export const PRACTICAL_VETO_LIST = [
  '未拉闸断电、未验电即进行接线或检修操作',
  '救护触电者时直接徒手拉拽未脱离电源的触电者',
  '带电设备火灾选用水基或泡沫灭火器',
  '电动机正反转电路缺少互锁保护，造成两接触器同时吸合相间短路',
  '低压配电柜停电先拉刀闸（带负荷拉刀闸）或送电先合刀闸顺序严重错误',
  '未验电即装设临时接地线，或接地线先接导体端后接接地端',
  '电流互感器二次侧开路运行',
];

/* ============================== 科目一：电工仪表 ============================== */

export const METER_MODES = [
  { id: 'acV', label: '交流电压 ~V', unit: 'V', ranges: [200, 750] },
  { id: 'dcV', label: '直流电压 ⎓V', unit: 'V', ranges: [2, 20, 200] },
  { id: 'ohm', label: '电阻 Ω', unit: 'Ω', ranges: [200, 2000, 20000] },
  { id: 'beep', label: '通断蜂鸣 ·)))', unit: 'Ω', ranges: [200] },
];

export const METER_TARGETS = [
  { id: 'socket', name: '墙壁五孔插座（通电）', kind: 'ac', voltage: 221.4, isLive: true, hint: '火线与零线之间，交流电' },
  { id: 'lamp', name: '通电照明灯两端', kind: 'ac', voltage: 219.8, isLive: true, hint: '闭合开关后灯头两端' },
  { id: 'battery', name: '1.5V 干电池', kind: 'dc', voltage: 1.52, isLive: true, hint: '有正负极之分的直流电源' },
  { id: 'resistor', name: '断电电阻 R（标称 200Ω）', kind: 'res', resistance: 198, isLive: false, hint: '已断电的小型色环电阻' },
  { id: 'wire', name: '一段完好铜导线两端', kind: 'res', resistance: 0.2, isLive: false, hint: '检查导线是否导通' },
  { id: 'switchOff', name: '断开状态下的开关两端', kind: 'res', resistance: Infinity, isLive: false, hint: '触点分断，回路不通' },
];

/**
 * 万用表测量模拟
 * @param {{targetId:string, mode:string, range:number, reversed?:boolean}} opts
 */
export function measureMultimeter({ targetId, mode, range, reversed = false }) {
  const target = METER_TARGETS.find((t) => t.id === targetId);
  const modeDef = METER_MODES.find((m) => m.id === mode);
  if (!target || !modeDef) {
    return { ok: false, reading: 'ERR', unit: '', verdict: 'warn', title: '参数无效', message: '请选择测量对象与万用表挡位。' };
  }
  const r = Number(range) || modeDef.ranges[0];

  // 带电电阻/蜂鸣档：严重违规
  if ((mode === 'ohm' || mode === 'beep') && target.kind !== 'res') {
    return {
      ok: false,
      reading: mode === 'beep' ? '蜂鸣乱响' : 'OL / 损坏',
      unit: '',
      verdict: 'danger',
      title: '严禁带电测量电阻（或通断挡）！',
      message: `${target.name}带有电压，用电阻/蜂鸣挡测量等于把表内电池与外电源叠加，轻则烧毁万用表与保险管，重则电弧伤人。正确做法：先断开电源并验电，确认无电后再测。`,
      keyPoint: '考点：测电阻/通断必须先断电，并确认电容性元件已放电。',
    };
  }

  if (mode === 'acV' || mode === 'dcV') {
    if (target.kind === 'res') {
      return {
        ok: false,
        reading: '0.00',
        unit: 'V',
        verdict: 'warn',
        title: '无电压输出',
        message: `${target.name}本身不是电源，电压挡测得约 0V。若要测其阻值，请切换到电阻 Ω 挡。`,
        keyPoint: '电阻元件只有两端施加电压时才有压降；测电压并联、测电流串联。',
      };
    }
    if (target.kind === 'ac' && mode === 'dcV') {
      return {
        ok: false,
        reading: '≈ 0.0（数值跳动）',
        unit: 'V',
        verdict: 'warn',
        title: '交直流挡位选错',
        message: '用直流电压挡测交流电，读数接近 0 且跳动，不能据此判断“没电”！误判断为无电极易触电。测交流 220V 应选交流电压挡（~V，220V 选 750V 量程）。',
        keyPoint: '验电确认有无电压必须用交流电压挡，并先在有电处验证表计正常。',
      };
    }
    if (target.kind === 'dc' && mode === 'acV') {
      return {
        ok: false,
        reading: (target.voltage * 1.6).toFixed(2),
        unit: 'V',
        verdict: 'warn',
        title: '交直流挡位选错',
        message: '用交流电压挡测直流电池，读数虚高失真（约为真实值的 √2 倍上下），不能作为判断依据。直流电池应选直流电压挡（⎓V）。',
        keyPoint: '直流选 ⎓V、交流选 ~V；表笔接反直流读数为负。',
      };
    }
    if (r <= target.voltage) {
      return {
        ok: false,
        reading: 'OL',
        unit: target.kind === 'ac' ? 'V~' : 'V⎓',
        verdict: 'danger',
        title: `量程过小（${r}V 挡测 ${Math.round(target.voltage)}V）！`,
        message: `超量程测量会烧坏万用表内部分流/分压元件。未知电压大小应先打到最高电压挡试测，再逐步换到合适量程。${target.kind === 'ac' ? '测 220V 市电应选 750V 交流电压挡。' : ''}`,
        keyPoint: '量程选择原则：被测量不超过量程上限，且尽量落在满量程 1/3～2/3 以上区域。',
      };
    }
    if (target.kind === 'dc') {
      const val = reversed ? -target.voltage : target.voltage;
      return {
        ok: true,
        reading: val.toFixed(2),
        unit: 'V⎓',
        verdict: reversed ? 'warn' : 'pass',
        title: reversed ? '读数为负：表笔接反了' : '直流电压测量正确',
        message: reversed
          ? `红表笔接在了电池负极、黑表笔接正极，显示 -${target.voltage.toFixed(2)} V。绝对值正确但极性接反，调换表笔即可。`
          : `红表笔接正极、黑表笔接负极，并联在电池两端，读数 ${target.voltage.toFixed(2)} V，选 ${r}V 量程准确合适。`,
        keyPoint: '直流电压：并联测量、红正黑负、读负知反。',
      };
    }
    return {
      ok: true,
      reading: target.voltage.toFixed(1),
      unit: 'V~',
      verdict: 'pass',
      title: '交流电压测量正确',
      message: `选交流电压 ~V、${r}V 量程（能承受 220V 且接近量程），两表笔分别并接火线与零线，读数约 ${target.voltage.toFixed(1)} V。注意手指不触碰表笔金属部分。`,
      keyPoint: '交流不分正负极，但严禁手碰金属探针、严禁表笔插在电流孔测电压。',
    };
  }

  // ohm 或 beep，此时 target.kind === 'res'
  const res = target.resistance;
  if (mode === 'beep') {
    const beep = res < 50;
    return {
      ok: true,
      reading: beep ? '0.2' : 'OL',
      unit: 'Ω',
      verdict: beep ? 'pass' : 'pass',
      title: beep ? '蜂鸣器响：回路导通' : '蜂鸣不响（OL）：回路断开',
      message: beep
        ? `显示约 ${res} Ω 并发出“哔——”声，说明导线/触点接触良好。蜂鸣档只用于粗略判断通断，不能测精确阻值。`
        : '屏幕显示 OL 且不发声，说明被测两点之间开路（如开关触点断开、导线内部断线）。',
      keyPoint: '通断蜂鸣挡用于查断路故障非常方便，但同样必须断电测量！',
    };
  }
  if (res === Infinity) {
    return {
      ok: true,
      reading: 'OL',
      unit: 'Ω',
      verdict: 'pass',
      title: '阻值无穷大（开路）',
      message: '显示 OL 表示电阻无穷大。开关断开时两端阻值无穷大；若闭合开关仍显示 OL，说明开关触点接触不良或接线端子松脱。',
      keyPoint: 'OL 有两个含义：开路（超出量程/断路）或超量程，结合测量对象判断。',
    };
  }
  if (r < res) {
    return {
      ok: false,
      reading: 'OL',
      unit: 'Ω',
      verdict: 'warn',
      title: '电阻量程偏小',
      message: `被测电阻约 ${res} Ω，超过当前 ${r} Ω 挡位上限，显示 OL。请换大一挡量程重新测量。`,
      keyPoint: '电阻档显示 OL 不一定是断路，也可能是量程太小！',
    };
  }
  const unitText = r >= 20000 ? 'kΩ' : 'Ω';
  const display = r >= 20000 ? (res / 1000).toFixed(2) : String(Math.round(res));
  return {
    ok: true,
    reading: display,
    unit: `${unitText}（挡位显示 ${display}${unitText}）`,
    verdict: 'pass',
    title: '电阻测量规范准确',
    message: `断电后用 ${r} Ω 挡测量，被测电阻约 ${res} Ω，读数正常（200Ω 标称电阻实测 198Ω 属允许误差）。测完若长期不用请将旋钮打到 OFF。`,
    keyPoint: '指针万用表测电阻还要“机械调零 + 欧姆调零”，换欧姆挡位必须重新欧姆调零；数字表直接显示阻值。',
  };
}

/* ------------------------------ 钳形电流表 ------------------------------ */

export const CLAMP_ITEMS = [
  { id: 'ac-circuit', name: '单相负载相线电流', current: 8.6, unit: 'A' },
  { id: 'motor-line', name: '电动机一相线电流', current: 12.4, unit: 'A' },
];

export function measureClamp({ targetId = 'ac-circuit', wires = 1, turns = 1, clampClosed = true } = {}) {
  const item = CLAMP_ITEMS.find((c) => c.id === targetId) || CLAMP_ITEMS[0];
  const n = Math.max(1, Math.floor(Number(turns) || 1));
  if (!clampClosed) {
    return {
      reading: '0.00 A',
      verdict: 'warn',
      title: '钳口未闭合',
      message: '钳口有缝隙或污物会导致磁路磁阻增大、读数严重偏小。使用前应清理钳口，确保钳口紧密闭合，必要时按扳机重新开合一次。',
      keyPoint: '测前先机械调零，钳口闭合无缝隙。',
    };
  }
  if (wires === 2) {
    return {
      reading: '≈ 0.00 A',
      verdict: 'warn',
      title: '同时钳住了火线与零线（两根线）！',
      message: `单相负载正常工作电流约 ${item.current} A，但火线与零线电流大小相等、方向相反，磁通相互抵消，钳形表读数接近 0！正确做法：只钳入其中一根导线（相线或零线）。`,
      keyPoint: '钳形表“钳一根”：钳两根工作线读数为零；漏电测量时才钳相零两根（正常漏电为 0，漏电时读数为漏电电流）。',
    };
  }
  const actual = item.current * n;
  return {
    reading: `${actual.toFixed(2)} A`,
    verdict: 'pass',
    title: n === 1 ? '钳形电流表测量正确' : `绕线 ${n} 匝测量正确`,
    message: n === 1
      ? `钳口只套住一根导线、钳口闭合、垂直放置，读数 ${actual.toFixed(2)} A。测小电流若数值不稳定，可绕匝测量提高精度。`
      : `导线在钳口绕 ${n} 匝，表头显示 ${actual.toFixed(2)} A 为“放大后的读数”，实际电流 = 显示值 ÷ 匝数 = ${(actual / n).toFixed(2)} A。`,
    keyPoint: '小电流测量公式：实际电流 I = 表盘读数 ÷ 导线穿过钳口的匝数。严禁在测量中换挡！',
  };
}

/* ------------------------------ 兆欧表（摇表）步骤演练 ------------------------------ */

export const MEGOHM_STEPS = [
  { id: 'select-check', title: '选表与外观检查', detail: '低压设备选 500V 兆欧表（高压设备才用 1000V/2500V），检查表壳、测试线绝缘完好。', warn: '' },
  { id: 'calibrate', title: '开路、短路校验表计', detail: '开路空摇指针指“∞”，两测试线瞬间短接轻摇指针应指“0”（短路校验要点到为止，不可久摇），证明表计完好。', warn: '' },
  { id: 'cut-power', title: '被测设备断电、放电并隔离', detail: '切断被测线路/设备电源并验电，对电容性设备放电，拆开与其他回路相连的线，必要时拆除避雷器/仪表等怕高压元件。', warn: '未断电就摇绝缘是严重违规（带电测绝缘可触电并烧表）！' },
  { id: 'wire', title: '正确接线 L / E / G', detail: 'L（线路端）接被测导体，E（接地端）接地或设备外壳，G（屏蔽端）接绝缘表面屏蔽环以消除表面泄漏误差。', warn: '' },
  { id: 'crank', title: '均匀摇动读数', detail: '由慢到快稳定在约 120 r/min，摇动 1 分钟后读取绝缘电阻值（单位 MΩ），普通低压线路/设备绝缘电阻应 ≥0.5 MΩ。', warn: '' },
  { id: 'discharge', title: '断电放电后拆线', detail: '测完后先断开 L 端测试线（或在保持摇动下先断开），再停止摇表，随后对被测设备充分放电后再拆线。', warn: '未放电就拆线或触碰线芯，残余电荷会造成电击！' },
];

/* ------------------------------ 安全工器具与标示牌 ------------------------------ */

export const SAFETY_TOOLS = [
  { id: 'tester', name: '低压验电笔', icon: '🖊️', cat: '验电器具', use: '检验 60～500V 导体是否带电。使用时手指必须接触笔尾金属体，笔尖接触被测部位，氖管发光即带电。', check: '先在已知有电体上验证验电笔完好；检查氖管、窗孔清晰，不得受潮。', wrong: '手指不碰笔尾金属体（不发光误判无电）；只验一相不确认相间。' },
  { id: 'gloves', name: '绝缘手套', icon: '🧤', cat: '辅助绝缘安全用具', use: '低压带电作业或操作隔离开关时防止手部直接接触带电体或触电电弧。', check: '外观无破损、无针孔裂纹；做“充气挤压试验”（卷压袖口向手掌吹气/挤压，看是否漏气）；检查试验合格标签未过期（一般 6 个月试验一次）。', wrong: '当作一般工作手套戴着手抓尖锐金属毛刺；超期未试验继续使用。' },
  { id: 'boots', name: '绝缘靴', icon: '🥾', cat: '辅助绝缘安全用具', use: '使人体与地面保持绝缘，防止跨步电压触电，并可防止脚触带电导体。', check: '无破损、无潮湿、靴底花纹清晰，试验合格标签在有效期内。', wrong: '把绝缘靴当雨鞋在积水带电场所随意行走而不检查靴面破损。' },
  { id: 'rod', name: '绝缘棒（拉闸杆）', icon: '🦯', cat: '基本绝缘安全用具', use: '直接操作高压/低压隔离开关、跌落式熔断器，或挑开触电者身上的带电导线（相应电压等级）。', check: '表面干燥清洁、无裂纹；工作部分金属钩完好；握手部分有护环且绝缘部分长度符合电压等级。', wrong: '雨天户外不戴绝缘手套不加防雨罩使用普通绝缘棒。' },
  { id: 'mat', name: '绝缘垫（绝缘胶垫）', icon: '🟩', cat: '辅助绝缘安全用具', use: '铺在配电柜、开关柜操作位置地面，增强操作者与地之间的绝缘。', check: '表面清洁无油污、无破损裂纹，厚度满足电压等级要求。', wrong: '绝缘垫卷边翘起造成人员绊倒，或积满水失去绝缘作用。' },
  { id: 'helmet', name: '安全帽', icon: '🪖', cat: '个人防护用品', use: '防止高处落物打击头部、防止头部碰撞障碍物，电工作业防触电安全帽还能耐一定电压。', check: '帽壳无裂纹凹陷、帽衬与帽壳之间有 25～50 mm 缓冲间距、下颌带完好；在有效期内使用。', wrong: '不系下颌带（低头或遇风帽子掉落失去保护）；帽内再垫厚棉帽影响缓冲。' },
  { id: 'belt', name: '安全带（电工安全带）', icon: '🦺', cat: '登高防护用具', use: '登高作业（杆塔、梯上作业）防止高处坠落。', check: '织带无断股、割伤、霉变，金属挂钩无裂纹变形且自锁灵活。', wrong: '“低挂高用”！必须高挂低用，挂在牢固构件上，不得挂在活动或不牢固物体上。' },
  { id: 'groundWire', name: '携带型临时接地线', icon: '🔗', cat: '接地安全用具', use: '停电检修时装设在已验电的导体与接地极之间，防止突然来电及感应电伤人，截面不小于 25 mm² 多股软铜线。', check: '多股软铜线无断股、线夹无松动锈蚀、绝缘棒完好透明护套可见线芯。', wrong: '不带线夹直接缠绕在导体上（接触不良）；接地顺序颠倒（先接导体端后接接地端）。' },
  { id: 'barrier', name: '遮栏（围栏）', icon: '🚧', cat: '防护设施', use: '将带电体与工作人员隔离，限制人员误入带电间隔或接近高压带电部位。', check: '稳固无倾倒、高度足够（一般不低于 1.7 m）、网孔不能伸入手指。', wrong: '遮栏门敞开不锁、未挂“止步，高压危险！”标示牌。' },
  { id: 'sign', name: '安全标示牌', icon: '🪧', cat: '标识安全用具', use: '提醒人员注意或禁止操作。悬挂在已拉闸的开关把手、检修地点、接地刀闸等处。', check: '字迹清晰、无破损；尺寸颜色符合 GB 2894 规范（禁止为白底红圈斜杠黑字/红字等）。', wrong: '检修时错挂“在此工作”与“禁止合闸”混用；送电后忘记拆除标示牌。' },
];

export const SIGN_CATEGORIES = {
  forbid: { label: '禁止标志', bg: '#ffffff', stroke: '#dc2626', text: '#111827', ring: true },
  warn: { label: '警告标志', bg: '#facc15', stroke: '#111827', text: '#111827', triangle: true },
  instruct: { label: '指令标志', bg: '#2563eb', stroke: '#2563eb', text: '#ffffff' },
  prompt: { label: '提示标志', bg: '#16a34a', stroke: '#16a34a', text: '#ffffff' },
};

export const SAFETY_SIGNS = [
  { id: 'no-close', name: '禁止合闸，有人工作！', cat: 'forbid', sub: '白底红圈红斜杠 · 黑字' },
  { id: 'stop-hv', name: '止步，高压危险！', cat: 'warn', sub: '黄底黑边正三角形 · 黑色感叹/图案' },
  { id: 'work-here', name: '在此工作', cat: 'prompt', sub: '绿底白字（提示标志）' },
  { id: 'climb-here', name: '从此上下', cat: 'prompt', sub: '绿底白字（提示标志）' },
  { id: 'no-climb', name: '禁止攀登，高压危险！', cat: 'forbid', sub: '白底红圈红斜杠 · 黑字' },
  { id: 'must-ground', name: '必须戴绝缘手套', cat: 'instruct', sub: '蓝底白图（指令标志）' },
];

export const SIGN_PLACEMENTS = [
  { id: 'p1', scene: '在线路开关上停电检修，已拉开断路器和隔离开关并验电挂接地线。为防止他人误送电，开关操作手柄上应悬挂哪块标示牌？', answer: 'no-close', explain: '一经合闸即可送电到工作地点的断路器/隔离开关操作手柄上，必须悬挂“禁止合闸，有人工作！”。' },
  { id: 'p2', scene: '配电室高压开关柜前设有遮栏（围栏），为防止无关人员越过遮栏靠近带电体，遮栏上应悬挂哪块标示牌？', answer: 'stop-hv', explain: '施工地点临近带电设备的遮栏上、室外工作地点围栏上悬挂“止步，高压危险！”。' },
  { id: 'p3', scene: '已验电并装设好接地线的检修杆塔/设备处，表明工作人员可以在此位置进行作业，应悬挂哪块标示牌？', answer: 'work-here', explain: '在工作地点或检修设备上悬挂“在此工作！”提示标志。' },
  { id: 'p4', scene: '检修人员需要通过爬梯上下检修杆塔，为了指明允许攀登的位置，梯子上应悬挂哪块标示牌？', answer: 'climb-here', explain: '允许工作人员上下铁架或梯子的位置悬挂“从此上下！”，防止误登带电设备。' },
  { id: 'p5', scene: '邻近带电设备的铁架或梯子上，禁止工作人员误攀登，应悬挂哪块标示牌？', answer: 'no-climb', explain: '禁止攀登的带电设备构架、梯子上悬挂“禁止攀登，高压危险！”。' },
];

export function checkSignPlacement(placeId, signId) {
  const p = SIGN_PLACEMENTS.find((x) => x.id === placeId);
  if (!p) return { correct: false, message: '未找到题目' };
  const correct = p.answer === signId;
  const chosen = SAFETY_SIGNS.find((s) => s.id === signId);
  return {
    correct,
    message: correct ? `✔ 正确！应悬挂“${chosen.name}”。${p.explain}` : `✘ 不正确。“${chosen?.name || signId}”不是此处应挂的标示牌。${p.explain}`,
    explain: p.explain,
  };
}

/* ============================== 科目二：隐患排除场景 ============================== */

export const HAZARD_SCENES = [
  {
    id: 'box',
    title: '场景一：低压配电箱与线路',
    subtitle: '点击图中你认为是隐患的位置（共 8 处隐患，另有 4 处规范做法作干扰项）。',
    viewBox: '0 0 900 500',
    items: [
      { id: 'b-door', x: 62, y: 55, w: 360, h: 385, label: '配电箱箱门缺失/敞开，箱内积尘并放有杂物', isHazard: true, harm: '箱门缺失使带电部位外露，人员易误触触电；箱内放杂物易造成短路和火灾隐患。', fix: '恢复配电箱门并配锁，保持关闭；清理箱内杂物积尘，保持清洁干燥。' },
      { id: 'b-copper', x: 118, y: 104, w: 86, h: 58, label: '熔断器用铜丝代替熔体', isHazard: true, harm: '铜丝熔点高、电阻率低，短路时不能及时熔断，会导致导线绝缘烧毁甚至引发火灾。', fix: '按回路负荷电流选配标准规格熔体（或断路器），严禁用铜丝、铁丝代替熔体。' },
      { id: 'b-npe', x: 330, y: 210, w: 78, h: 50, label: 'N 排与 PE 排混接在一起', isHazard: true, harm: '工作零线与保护地线混接，正常电流会流入 PE 线使设备金属外壳带电；同时也会使漏电保护器误动或失效。', fix: 'N 端子排与 PE 端子排分开独立设置，N 排绝缘安装，PE 排与箱体可靠电气连接并接地。' },
      { id: 'b-bypass', x: 232, y: 112, w: 98, h: 66, label: '插座回路从漏保进线侧直接取电（旁路漏保）', isHazard: true, harm: '插座回路不在漏电保护器保护范围内，发生漏电时漏保不会跳闸，触电伤亡风险极大。', fix: '插座回路必须接在漏电保护器出线侧，严禁从进线侧引接负荷绕过保护。' },
      { id: 'b-zeroSw', x: 580, y: 62, w: 120, h: 86, label: '灯开关控制零线（火线直接进灯头）', isHazard: true, harm: '开关断开零线后，灯头中心触点仍带 220V 电压，换灯泡时触碰灯头极易触电。', fix: '改接火线进开关、零线进灯头（控火不控零）；灯头火线接中心触点、零线接螺纹圈。' },
      { id: 'b-multi', x: 712, y: 168, w: 145, h: 108, label: '一台断路器（一闸）同时控制两台电动机', isHazard: true, harm: '违反“一机一闸一漏一箱”原则；一台检修时无法单独可靠断电，另一台启动冲击还会误跳闸。', fix: '每台电动机独立配置控制开关（断路器/接触器）与漏电保护装置，一机一闸。' },
      { id: 'b-noPe', x: 700, y: 342, w: 96, h: 86, label: '电动机金属外壳 PE 接地线断开未接', isHazard: true, harm: '绝缘损坏漏电时外壳带电且无法通过 PE 将故障电流引走，人体触及外壳即触电。', fix: '恢复电动机外壳至 PE 接地排的可靠保护接地连接，黄绿线无接头。' },
      { id: 'b-bare', x: 474, y: 338, w: 92, h: 76, label: '导线绝缘层破损、铜芯外露', isHazard: true, harm: '绝缘破损铜芯外露，人员触碰或受潮即漏电，两根裸线靠近还会造成短路打火。', fix: '断电后更换破损导线（或用绝缘胶布规范半叠包恢复绝缘），并穿管/入槽保护。' },
      { id: 's-mcb', x: 116, y: 174, w: 86, h: 58, label: 'C16 断路器配 2.5mm² 铜导线且端子接线紧固', isHazard: false, note: '✔ 合规：断路器额定电流与导线载流量匹配，接线端子压接牢固，无裸露过长铜芯。' },
      { id: 's-pebar', x: 436, y: 214, w: 72, h: 48, label: '箱体专用 PE 排有黄绿接地线可靠接地', isHazard: false, note: '✔ 合规：配电箱金属外壳与专用 PE 排可靠连接并接地（黄绿双色线）。' },
      { id: 's-gland', x: 226, y: 424, w: 110, h: 42, label: '进出箱导线在穿板孔处装有橡胶护口', isHazard: false, note: '✔ 合规：导线进出金属箱体有护口保护，防止箱体铁皮毛刺割破导线绝缘。' },
      { id: 's-label', x: 430, y: 62, w: 70, h: 46, label: '箱面张贴“当心触电”警告标志', isHazard: false, note: '✔ 合规：配电箱明显位置张贴电气安全警示标识，提醒非电工勿动。' },
    ],
  },
  {
    id: 'light',
    title: '场景二：照明与插座回路',
    subtitle: '点击图中存在触电/火灾隐患的位置（共 8 处隐患，4 处规范做法干扰）。',
    viewBox: '0 0 900 500',
    items: [
      { id: 'l-zsw', x: 60, y: 82, w: 118, h: 96, label: '墙壁开关串在蓝色零线回路中（控零不控火）', isHazard: true, harm: '开关断开的是零线，灯具两端对地仍有 220V 电压，更换灯泡时极易触电。', fix: '改为火线进开关 L、开关 L1 出线到灯头中心触点，零线直接进灯头螺纹端。' },
      { id: 'l-shellLive', x: 232, y: 38, w: 132, h: 106, label: '螺口灯头中心触点接零线、外螺纹口接火线', isHazard: true, harm: '灯泡金属螺纹部分全部带电裸露！装卸灯泡手触螺纹即触电。', fix: '火线（经开关）必须接灯头中心弹簧触点，零线接螺纹套。' },
      { id: 'l-rev', x: 438, y: 148, w: 132, h: 136, label: '五孔插座左孔接火线、右孔接零线（左火右零）', isHazard: true, harm: '火零反接使电器开关/温控器断开后内部仍带电，插拔电器和检修设备触电风险大。', fix: '按“左零右火上接地”规范接线：左孔 N 接蓝零线、右孔 L 接红火线、上孔 E 接黄绿 PE。' },
      { id: 'l-nope', x: 618, y: 148, w: 132, h: 136, label: '三孔/五孔插座上接地孔 PE 端子空着未接线', isHazard: true, harm: '保护接地缺失！一旦电器绝缘损坏漏电，金属外壳带电无法引走。', fix: '可靠连接黄绿双色 PE 保护地线至上接地端子，PE 线严禁串接开关或熔断器。' },
      { id: 'l-tape', x: 196, y: 240, w: 92, h: 82, label: '灯头接线头胶布松散脱落、铜芯裸露', isHazard: true, harm: '接头绝缘未恢复且接触不良，易发热打火或使人触碰触电。', fix: '重新紧固接线并缠绕绝缘胶带半叠包 2 层以上恢复绝缘。' },
      { id: 'l-strip', x: 430, y: 350, w: 160, h: 110, label: '插线板串联插线板，同时插多个大功率电器超负荷', isHazard: true, harm: '插排串接及超负荷使插座、导线长时间过流发热，极易引燃周围可燃物引发火灾。', fix: '大功率电器使用专用插座与专线回路，禁止插排串插排超负荷运行。' },
      { id: 'l-panel', x: 60, y: 308, w: 108, h: 122, label: '开关面板破裂残缺、带电触头外露', isHazard: true, harm: '面板破损后手指或异物可直接触及带电接线端子，触电风险高。', fix: '立即停电更换同规格完好面板，固定螺钉齐全牢固。' },
      { id: 'l-hang', x: 752, y: 38, w: 110, h: 150, label: '灯泡悬吊过低（距地约 1.3m），灯头无灯罩且无防护', isHazard: true, harm: '灯具安装高度低于安全距离（一般场所灯泡距地不宜低于 2m），人员活动易碰碎玻璃并触电。', fix: '提高灯具安装高度（≥2m 或按规范 2.5m），加装灯罩/防护网。' },
      { id: 's-pipe', x: 368, y: 38, w: 48, h: 246, label: '照明导线穿阻燃 PVC 管沿墙敷设', isHazard: false, note: '✔ 合规：室内配线穿管保护，防止机械损伤并便于散热检修。' },
      { id: 's-socketOk', x: 764, y: 318, w: 108, h: 110, label: '另一处插座左零右火上接地，接线完整', isHazard: false, note: '✔ 合规：对照插座接线规范，左孔蓝线（N）、右孔红线（L）、上孔黄绿 PE。' },
      { id: 's-rcd', x: 610, y: 356, w: 108, h: 100, label: '照明插座回路配电箱内装有 30mA 漏电保护器', isHazard: false, note: '✔ 合规：插座与潮湿场所回路装设额定剩余动作电流不大于 30mA 的漏电保护器。' },
      { id: 's-lampPe', x: 260, y: 160, w: 84, h: 40, label: '金属灯具外壳连接了黄绿 PE 线', isHazard: false, note: '✔ 合规：Ⅰ类金属灯具金属外壳可靠接 PE 保护线。' },
    ],
  },
  {
    id: 'site',
    title: '场景三：施工现场临时用电',
    subtitle: '点击现场不符合 TN-S 临时用电与作业安全规范的位置（共 8 处隐患，4 处规范做法）。',
    viewBox: '0 0 900 500',
    items: [
      { id: 't-100ma', x: 84, y: 96, w: 118, h: 128, label: '开关箱漏电保护器额定动作电流 100mA', isHazard: true, harm: '末端开关箱漏保动作电流应 ≤30mA（潮湿场所 15mA）、动作时间 ≤0.1s；100mA 时人触电无法可靠保护。', fix: '更换为额定剩余动作电流 30mA、动作时间 0.1s 的合格漏电保护器，并定期按 T 试验按钮检查。' },
      { id: 't-pen', x: 230, y: 60, w: 110, h: 92, label: 'PE 线与 N 线在总箱之后再次合并成一根线', isHazard: true, harm: 'TN-S 系统 PE 与 N 应严格分开（五线制）。合并后 PE 断线或漏电时保护失效，漏保也会因分流拒动。', fix: '采用五芯电缆，PE 与 N 全程独立敷设，总配电箱后 N 与 PE 严禁再合并或重复连接。' },
      { id: 't-pefuse', x: 232, y: 190, w: 112, h: 70, label: '黄绿 PE 保护线上装了熔断器', isHazard: true, harm: 'PE 线串接熔断器一旦熔断，设备失去保护接地；故障电流使外壳带高电压且持续存在。', fix: '立即拆除 PE 线上的熔断器/开关，PE 线必须始终保持连续可靠连接。' },
      { id: 't-water', x: 366, y: 356, w: 196, h: 88, label: '电缆线浸在积水地面上敷设，外皮还有破损', isHazard: true, harm: '积水浸泡破损电缆导致漏电扩散至整个积水区，跨步电压触电极易造成群死群伤。', fix: '清理积水，电缆架空敷设或穿管埋地保护，修复/更换破损电缆。' },
      { id: 't-tool', x: 600, y: 214, w: 114, h: 112, label: 'Ⅰ类手持电动工具金属外壳未接 PE 且电源线破皮', isHazard: true, harm: 'Ⅰ类工具依靠基本绝缘 + 保护接地防触电，外壳不接地且电线破皮，漏电即外壳带电伤人。', fix: '改用完好电源线并可靠连接 PE 线，使用 II 类（双重绝缘）工具，配 30mA 漏保。' },
      { id: 't-flam', x: 84, y: 304, w: 160, h: 80, label: '配电箱周围堆满木板、泡沫等易燃物', isHazard: true, harm: '配电箱内触点电弧或短路火花极易引燃周边易燃物，扩大火灾并阻断操作通道。', fix: '清理配电箱周围 1m 内易燃杂物，保持配电箱通风干燥与操作空间畅通。' },
      { id: 't-ext', x: 270, y: 322, w: 72, h: 108, label: '灭火器压力表指针在红区（欠压）且被杂物遮挡', isHazard: true, harm: '灭火器欠压失效且被遮挡，电气火灾初起时无法及时取用扑救。', fix: '立即更换压力正常的合格灭火器（干粉或二氧化碳），放置在明显易取位置。' },
      { id: 't-live', x: 748, y: 214, w: 124, h: 156, label: '电工未戴绝缘手套、站在潮湿地面单人带电接线', isHazard: true, harm: '带电作业未做个人绝缘防护、无人监护且环境潮湿，一旦触电无人救助且电流更大。', fix: '坚持停电作业（停电→验电→挂地线）；确需带电作业须经审批、两人作业一人监护、穿戴绝缘防护用品。' },
      { id: 's-1m1b', x: 424, y: 66, w: 118, h: 136, label: '右侧分配电箱：一机一闸一漏一箱，PE 端子排独立', isHazard: false, note: '✔ 合规：每台设备配独立开关箱与 30mA 漏保，N 排 PE 排分开设置。' },
      { id: 's-ground', x: 578, y: 66, w: 92, h: 136, label: 'PE 线重复接地极与黄绿引下线连接规范', isHazard: false, note: '✔ 合规：PE 线在开关箱处做重复接地（接地电阻不大于 10Ω），黄绿接地线连接牢固。' },
      { id: 's-volt36', x: 704, y: 64, w: 124, h: 136, label: '行灯照明采用隔离变压器降压至 36V 安全电压', isHazard: false, note: '✔ 合规：一般干燥施工场所行灯采用 36V 安全电压（注意必须经隔离变压器降压，不能用自耦变压器）。' },
      { id: 's-aisle', x: 706, y: 386, w: 166, h: 86, label: '安全疏散通道畅通，入口设有“必须戴安全帽”标志', isHazard: false, note: '✔ 合规：作业现场安全通道保持畅通，安全标志设置规范清晰。' },
    ],
  },
];

/**
 * 单次点击隐患点判定
 */
export function clickHazardItem(sceneId, state, itemId) {
  const scene = HAZARD_SCENES.find((s) => s.id === sceneId);
  const item = scene?.items.find((i) => i.id === itemId);
  if (!scene || !item) return { state, feedback: null };
  const found = new Set(state.found || []);
  const wrong = new Set(state.wrong || []);
  if (item.isHazard) {
    if (found.has(itemId)) {
      return { state: { found: [...found], wrong: [...wrong] }, feedback: { type: 'repeat', title: item.label, message: '这处隐患刚才已经找到了，继续排查其他区域吧。' } };
    }
    found.add(itemId);
    return {
      state: { found: [...found], wrong: [...wrong] },
      feedback: {
        type: 'found',
        title: `✔ 找到隐患：${item.label}`,
        message: `危害：${item.harm} 整改：${item.fix}`,
      },
    };
  }
  if (wrong.has(itemId)) {
    return { state: { found: [...found], wrong: [...wrong] }, feedback: { type: 'safe-repeat', title: item.label, message: '此项属于规范做法，不计隐患。' } };
  }
  wrong.add(itemId);
  return {
    state: { found: [...found], wrong: [...wrong] },
    feedback: { type: 'safe', title: `✘ 误报（这是合规项）：${item.label}`, message: item.note },
  };
}

export function gradeHazardScene(sceneId, state) {
  const scene = HAZARD_SCENES.find((s) => s.id === sceneId);
  if (!scene) return { foundCount: 0, total: 0, wrongCount: 0, score: 0, pass: false };
  const hazards = scene.items.filter((i) => i.isHazard);
  const foundCount = (state.found || []).filter((id) => hazards.some((h) => h.id === id)).length;
  const wrongCount = (state.wrong || []).filter((id) => scene.items.some((it) => it.id === id && !it.isHazard)).length;
  // 计分模拟：满分 100，每漏一处扣 10 分，每误报一处扣 5 分
  const missed = hazards.length - foundCount;
  const score = Math.max(0, 100 - missed * 10 - wrongCount * 5);
  const pass = foundCount === hazards.length && wrongCount === 0;
  return {
    foundCount,
    total: hazards.length,
    wrongCount,
    missed,
    score,
    pass,
    missedItems: hazards.filter((h) => !(state.found || []).includes(h.id)),
  };
}

/* ============================== 科目三：电动机控制仿真 ============================== */

export const MOTOR_WIRING_MODES = {
  jog: [
    { id: 'standard', label: '✅ 标准复合按钮接线（自锁 + 点动）' },
    { id: 'no-self-lock', label: '⚠ 故障演示：未接 KM 自锁线（按 SB2 才转、松开即停）' },
    { id: 'jog-no-nc', label: '⚠ 故障演示：点动常闭触头被短接（点动后自锁不放）' },
  ],
  reverse: [
    { id: 'standard', label: '✅ 标准双重互锁接线（按钮互锁 + 接触器互锁）' },
    { id: 'no-btn-interlock', label: '⚠ 故障演示：无按钮互锁（仅剩接触器电气互锁）' },
    { id: 'no-elec-interlock', label: '⚠ 故障演示：无接触器电气互锁（仅剩按钮互锁）' },
    { id: 'interlock-bypassed', label: '🔥 故障演示：双重互锁均被短接（按下双启动即短路）' },
    { id: 'phase-not-swapped', label: '⚠ 故障演示：KM2 主回路未换相（正反转同方向）' },
  ],
};

/**
 * 模拟三相异步电动机控制回路一个继电扫描周期（触点状态取自上一拍 prev）
 * 按钮语义：true 表示“已按下”（常闭触点断开、常开触点闭合）
 * prev: { km1, km2, selfLocked, qfTripped }
 */
export function simulateMotor(opts = {}) {
  const mode = opts.mode === 'reverse' ? 'reverse' : 'jog';
  const wiring = opts.wiring || 'standard';
  const power = opts.power !== false;
  const frTripped = Boolean(opts.frTripped);
  const btn = { stop: false, start: false, jog: false, rev: false, ...(opts.btn || {}) };
  const prev = {
    km1: Boolean(opts.prev?.km1),
    km2: Boolean(opts.prev?.km2),
    selfLocked: Boolean(opts.prev?.selfLocked),
    qfTripped: Boolean(opts.prev?.qfTripped),
    shortCircuitTrip: Boolean(opts.prev?.shortCircuitTrip),
  };

  const warnings = [];
  let fault = null;
  let shortCircuit = prev.qfTripped && prev.shortCircuitTrip;
  let shortCircuitTrip = prev.shortCircuitTrip && prev.qfTripped;
  let qfTripped = prev.qfTripped;
  const SHORT_MSG = 'KM1 与 KM2 同时吸合！L1 与 L3 相电源经两组主触头直接短接（相间短路）——断路器 QF 立即跳闸保护！这就是正反转必须设“双重互锁”的原因（排除故障前严禁强送电）。';
  let km1 = false;
  let km2 = false;
  let selfLocked = false;
  let branches = {};

  if (mode === 'jog') {
    // 控制回路：L1 → FU2 → FR(95-96 NC) → SB1(停止 NC) → X
    //   支路 A：X → [SB3 常闭 NC] → Y → (SB2 常开 NO ∥ KM 辅助常开 NO) → Z
    //   支路 B（点动）：X → SB3 常开 NO → Z（跨接在 SB3 常闭与启动/自锁支路两端，直达线圈前端）
    //   Z → KM 线圈 → L2
    const supplyLive = power && !qfTripped;
    const stopOk = supplyLive && !frTripped && !btn.stop;
    const sb3NcClosed = wiring === 'jog-no-nc' ? true : !btn.jog;
    // 显式自锁状态迁移（考虑按钮断-合先后顺序）：
    // 点动按下时 SB3 常闭先断开 → 自锁被解除（若常闭被短接则自锁不断，甚至通过自锁回路保持）；
    // 松开点动时 SB3 常开先断开使线圈失电 → 随后常闭才闭合，此时自锁已解除故不保持。
    if (!stopOk || wiring === 'no-self-lock') selfLocked = false;
    else if (btn.jog) selfLocked = wiring === 'jog-no-nc';
    else if (btn.start) selfLocked = true;
    else selfLocked = prev.selfLocked;

    km1 = stopOk && (selfLocked || btn.jog || (sb3NcClosed && btn.start));
    branches = {
      ctrlSupply: supplyLive,
      frClosed: !frTripped,
      stopClosed: !btn.stop,
      sb3NcClosed,
      sb3NoClosed: btn.jog,
      startClosed: btn.start,
      kmAuxClosed: prev.km1,
      kmAuxNowClosed: km1,
      runBranchLive: stopOk && sb3NcClosed && (btn.start || (wiring !== 'no-self-lock' && (prev.km1 || selfLocked))),
      jogBranchLive: stopOk && btn.jog,
      coil1Live: km1,
      main1Live: km1,
    };
    if (frTripped) warnings.push('热继电器 FR 过载动作，其常闭触头（95-96）断开使 KM 线圈失电。排除过载原因后需按“复位 FR”才能重新启动。');
    if (wiring === 'no-self-lock') warnings.push('未接自锁触头：按下启动按钮 SB2 才转，松开即停——失去了连续运转功能（只剩点动效果）。');
    if (wiring === 'jog-no-nc') warnings.push('SB3 常闭触头被短接：按下点动时自锁回路未被切断，松开点动按钮后 KM 自锁保持吸合，电动机由“点动”变成“连续运转停不下来”！');
  } else {
    // 正反转控制（复合按钮双重互锁）：
    // 公共：L1 → FU2 → FR NC → SB1(停止 NC) → P
    // 正转：P → SB3(反转按钮)常闭 [按钮互锁] → A → (SB2 常开 ∥ KM1 辅助常开) → B → KM2 辅助常闭 [电气互锁] → KM1 线圈 → L2
    // 反转：P → SB2(正转按钮)常闭 [按钮互锁] → C → (SB3 常开 ∥ KM2 辅助常开) → D → KM1 辅助常闭 [电气互锁] → KM2 线圈 → L2
    const supplyLive = power && !qfTripped;
    const commonOk = supplyLive && !frTripped && !btn.stop;
    const btnIntOn = wiring !== 'no-btn-interlock' && wiring !== 'interlock-bypassed';
    const elecIntOn = wiring !== 'no-elec-interlock' && wiring !== 'interlock-bypassed';
    const fwdBtnInterlock = btnIntOn ? !btn.rev : true;
    const revBtnInterlock = btnIntOn ? !btn.start : true;
    const fwdElecInterlock = elecIntOn ? !prev.km2 : true;
    const revElecInterlock = elecIntOn ? !prev.km1 : true;
    const rawCoil1 = commonOk && fwdBtnInterlock && (btn.start || prev.km1) && fwdElecInterlock;
    const rawCoil2 = commonOk && revBtnInterlock && (btn.rev || prev.km2) && revElecInterlock;

    if (rawCoil1 && rawCoil2 || shortCircuitTrip) {
      shortCircuit = true;
      shortCircuitTrip = true;
      qfTripped = true;
      // 断路器/熔断器瞬时切断电源，两接触器线圈随即失电释放
      km1 = false;
      km2 = false;
      fault = SHORT_MSG;
    } else {
      km1 = rawCoil1;
      km2 = rawCoil2;
    }
    branches = {
      ctrlSupply: commonOk && !qfTripped,
      stopClosed: !btn.stop,
      frClosed: !frTripped,
      sbStartNoClosed: btn.start,
      sbRevNoClosed: btn.rev,
      sbStartNcClosed: btnIntOn ? !btn.start : true,
      sbRevNcClosed: btnIntOn ? !btn.rev : true,
      km1AuxNoClosed: prev.km1,
      km2AuxNoClosed: prev.km2,
      km1AuxNcClosed: !prev.km1,
      km2AuxNcClosed: !prev.km2,
      fwdBtnInterlockClosed: fwdBtnInterlock,
      revBtnInterlockClosed: revBtnInterlock,
      fwdElecInterlockClosed: fwdElecInterlock,
      revElecInterlockClosed: revElecInterlock,
      coil1Live: km1,
      coil2Live: km2,
      main1Live: km1,
      main2Live: km2,
    };
    if (frTripped) warnings.push('热继电器 FR 过载保护动作，控制回路总电源断开，两个接触器均释放，电动机停转。');
    if (wiring === 'no-btn-interlock') warnings.push('已取消按钮互锁：正转运行中直接按反转按钮时，正转接触器 KM1 不会释放、反转 KM2 被电气互锁挡住，必须先按停止按钮 SB1。');
    if (wiring === 'no-elec-interlock') warnings.push('已取消接触器电气互锁：目前仅靠按钮互锁；一旦按钮触点粘连/卡住或互锁线被误接，两接触器就可能同时吸合。');
    if (wiring === 'interlock-bypassed') warnings.push('双重互锁均被短接：请按“同时按住 SB2+SB3”（或在互锁失效状态下操作）观察相间短路跳闸事故！');
    if (qfTripped && !shortCircuit) warnings.push('断路器 QF 处于跳闸脱扣状态，控制与主回路均无电。排除故障后请点击“合闸 QF 复位”。');
  }

  let motorDir = 'stop';
  let actualDir = 'stop';
  if (mode === 'jog') {
    motorDir = km1 ? 'fwd' : 'stop';
    actualDir = motorDir;
  } else if (!shortCircuit) {
    motorDir = km1 ? 'fwd' : km2 ? 'rev' : 'stop';
    actualDir = wiring === 'phase-not-swapped' && km2 ? 'fwd' : motorDir;
    if (wiring === 'phase-not-swapped' && km2) {
      fault = 'KM2 主回路未交换任意两相（相序未变），按下反转 KM2 虽吸合，但电动机仍按原方向（正转）运转！';
    }
  }

  return {
    mode, wiring, power, frTripped, qfTripped, shortCircuitTrip, km1, km2, selfLocked, coil1: km1, coil2: km2,
    shortCircuit,
    motorDir, actualDir,
    running: actualDir !== 'stop' && !qfTripped,
    branches,
    fault,
    warnings,
  };
}

/**
 * 连续推进若干扫描周期直至接触器状态稳定（模拟按下按钮后等待接触器机械吸合/释放的 200ms 过渡过程）
 */
export function settleMotor(opts = {}, maxScans = 10) {
  let prev = opts.prev || {};
  let res = simulateMotor({ ...opts, prev });
  for (let i = 1; i < maxScans; i++) {
    const nextPrev = { km1: res.km1, km2: res.km2, selfLocked: res.selfLocked, qfTripped: res.qfTripped, shortCircuitTrip: res.shortCircuitTrip };
    const same = Boolean(prev.km1) === nextPrev.km1 && Boolean(prev.km2) === nextPrev.km2
      && Boolean(prev.selfLocked) === nextPrev.selfLocked && Boolean(prev.qfTripped) === nextPrev.qfTripped;
    res = simulateMotor({ ...opts, prev: nextPrev });
    prev = nextPrev;
    if (same && !res.shortCircuit) break;
    if (res.shortCircuit) break;
  }
  return res;
}

export const MOTOR_DIAGNOSE_CASES = [
  {
    id: 'd1',
    mode: '单向带点动电路',
    symptom: '按下启动按钮 SB2 时电动机运转，一松开 SB2 电动机立即停转，点动按钮 SB3 正常。',
    options: [
      '热继电器 FR 常闭触头断开',
      'KM 辅助常开自锁触头未接或接线松脱',
      '停止按钮 SB1 常闭触头接反成了常开',
      '主回路 KM 主触头未闭合',
    ],
    answer: 1,
    explain: '按下 SB2 能转说明主回路、线圈和控制电源都正常；松手就停说明“自锁支路”没起作用——即并联在 SB2 两端的 KM 辅助常开触头未接入或开路。可用万用表电阻档断电测量该两点确认。',
  },
  {
    id: 'd2',
    mode: '单向带点动电路',
    symptom: '按下点动按钮 SB3 电动机转，松开 SB3 后电动机仍然继续运转停不下来（只能拉总闸断电）。',
    options: [
      '点动按钮 SB3 常闭触头被短接（或接成了常开位置）且自锁支路未断开',
      '启动按钮 SB2 规格电流太小',
      '电动机三相接线有一相接反',
      '熔断器 FU2 额定电流太小',
    ],
    answer: 0,
    explain: '点动原理是“按下时常开接通线圈、常闭同时断开自锁回路”。若常闭未串入或被短接，按下 SB3 时 KM 自锁已建立，松开后经自锁支路继续供电，电机便停不下来。',
  },
  {
    id: 'd3',
    mode: '电动机正反转电路',
    symptom: '正转（SB2）启动、自锁、停止均正常；但正转运行中直接按反转按钮 SB3 电动机仍保持正转，必须先按停止 SB1 才能再启动反转。',
    options: [
      'KM2 线圈断路',
      '接触器电气互锁与按钮互锁全部失效',
      '按钮互锁触头未接线（只有电气互锁在工作）',
      '主回路三相电源缺相',
    ],
    answer: 2,
    explain: '按钮互锁的作用正是实现“不按停止直接正反转切换”。缺少按钮互锁时，正转中按下 SB3，正转接触器 KM1 仍自锁吸合，其常闭互锁触头断开反转支路，所以 KM2 不能吸合。',
  },
  {
    id: 'd4',
    mode: '电动机正反转电路',
    symptom: '正转一切正常；按下反转按钮后 KM2 接触器吸合有“嗡嗡”声，但电动机转向与正转完全一样。',
    options: [
      'KM2 主触头出线未交换任意两相（如 L1、L3 未对调）',
      '反转控制回路没有自锁',
      '停止按钮接在了零线上',
      '热继电器动作电流整定偏小',
    ],
    answer: 0,
    explain: '三相电动机转向由电源相序决定。接触器吸合正常但转向不变，说明 KM2 支路输出到电动机的三相相序与 KM1 相同——必须将任意两相对调（常交换 L1 与 L3，中间相 L2→V 不动）。',
  },
  {
    id: 'd5',
    mode: '电动机运行控制',
    symptom: '电动机运行中突然停转，观察 KM 线圈未吸合，查线圈及按钮触点均良好，热继电器 FR 动作指示弹出。',
    options: [
      '熔断器 FU1 熔体太细',
      '电动机过载运行（或缺相运行导致电流增大）使热继电器双金属片受热弯曲动作',
      '交流接触器线圈额定电压 380V 误标为 220V',
      '控制回路导线颜色用错',
    ],
    answer: 1,
    explain: 'FR 热继电器动作弹起使 95-96 常闭触头断开，属于过载保护动作。应先查明过载原因（机械卡阻、负荷过重、电源缺相），待双金属片冷却后按复位按钮，严禁强行短接 FR 触头继续运行。',
  },
];

/* ------------------------------ 单相电能表 & 电流互感器 ------------------------------ */

export const ENERGY_METER_PRESETS = [
  { id: 'std', name: '✅ 标准接法：L进→1、N进→3、2→灯(火线)、4→灯(零线)', map: { L_in: 1, N_in: 3, lampL: 2, lampN: 4 } },
  { id: 'rev12', name: '⚠ 1、2 火线进出接反（L进→2、灯线→1）', map: { L_in: 2, N_in: 3, lampL: 1, lampN: 4 } },
  { id: 'allRev', name: '⚠ 2、4 作进线、1、3 作出线（全部进出颠倒）', map: { L_in: 2, N_in: 4, lampL: 1, lampN: 3 } },
  { id: 'nSwap', name: '⚠ 3、4 零线进出接反（N进→4、灯零→3）', map: { L_in: 1, N_in: 4, lampL: 2, lampN: 3 } },
];

export function checkEnergyMeterWiring(map, { switchOnNeutral = false } = {}) {
  const issues = [];
  let valid = true;
  let meterDir = 'forward';
  let lampOk = true;
  let neutralHazard = false;

  const m = map || {};
  const { L_in: li, N_in: ni, lampL: ll, lampN: ln } = m;
  const terminals = [li, ni, ll, ln];
  const uniqueOk = terminals.every((v) => Number.isInteger(v) && v >= 1 && v <= 4) && new Set(terminals).size === 4;

  if (!uniqueOk) {
    valid = false;
    lampOk = false;
    issues.push('接线不完整或同一端子接了多个来源：电能表四个端子 1、3 接电源进线，2、4 接负载出线，每个端子对应一根线。');
    return { valid: false, meterDir: 'stop', lampOk: false, neutralHazard: false, issues, summary: '接线不完整/错误，无法通电测试（严禁带电乱接）。' };
  }

  if (li === 2 && ni === 4) {
    meterDir = 'reverse';
    valid = false;
    issues.push('进线端错接在 2、4（把出线端当进线端）：电能表电压/电流线圈极性反接，铝盘反向转动（倒走字）。');
  } else if (li === 1 && ni === 3) {
    if (ll === 1 || ln === 1 || ll === 3 || ln === 3) {
      valid = false;
      lampOk = false;
      issues.push('负载出线接到了电源进线端子（1 或 3）上，未从 2、4 端子出线：负载不受正确控制且可能直接短接电源。');
      meterDir = 'stop';
    } else if (ll === 2 && ln === 4) {
      // 标准 1、3 进 2、4 出
    } else {
      valid = false;
      issues.push(`出线端子配对错误（灯 L 接 ${ll}、灯 N 接 ${ln}）：应为 2 号端子出火线经开关到灯，4 号端子出零线到灯。`);
    }
  } else {
    valid = false;
    lampOk = false;
    if (li === 2 && ll === 1) {
      meterDir = 'reverse';
      issues.push('火线 1、2 进出接反（火线从 2 进、1 出）：电流线圈电流方向相反，电能表反转倒走。');
    } else if (ni === 4 && ln === 3) {
      meterDir = 'stop';
      issues.push('零线 3、4 进出接反：电压线圈/计量回路接线错误，电能表不能正常正向计量（可能倒转或不转），且存在触电隐患。');
    } else {
      meterDir = 'stop';
      lampOk = false;
      issues.push('电源进线未按“1 接火线、3 接零线”接入：相位/极性错误，电能表无法正常计量。');
    }
  }

  if (switchOnNeutral) {
    neutralHazard = true;
    issues.push('开关串在零线回路（控零不控火）：灯熄灭时灯头中心触点仍带 220V 火线电压，换灯泡极易触电。');
  }

  return {
    valid: valid && !neutralHazard,
    meterDir,
    lampOk,
    neutralHazard,
    issues,
    summary: valid && !neutralHazard
      ? '接线完全正确：1、3 进（1 火 3 零），2、4 出（2 火 4 零），开关控火线，电能表正转计量准确，灯开关断开后灯头无电。'
      : issues.join(' '),
  };
}

export function checkCtWiring({ primarySeries = true, secondaryOpen = false, secondaryGrounded = true, ammeterSeries = true } = {}) {
  const issues = [];
  let danger = false;
  if (!primarySeries) {
    danger = true;
    issues.push('电流互感器一次绕组必须串联在被测主电路中！若并联接入电源相当于低阻抗线圈直接短路电源。');
  }
  if (!ammeterSeries) {
    danger = true;
    issues.push('电流表应串联在电流互感器二次回路中（接 K1、K2 端），并联接入将失去测量意义并可能造成短路。');
  }
  if (secondaryOpen) {
    danger = true;
    issues.push('【极度危险】电流互感器二次侧开路！一次侧大电流全部变成励磁磁通，二次绕组将感应出数千伏尖峰高压，击穿绝缘、灼伤人员并使铁芯剧烈过热。处理：立即停电，先将二次端子短接再检修。');
  }
  if (!secondaryGrounded) {
    issues.push('互感器二次侧必须有一点可靠接地（保护接地），防止一、二次绝缘击穿时高电压窜入二次侧危及人身。');
  }
  return {
    danger,
    ok: issues.length === 0,
    reading: secondaryOpen ? '高压危险 / 表针异常' : primarySeries && ammeterSeries && !danger ? '正常指示负载电流' : '测量无效',
    issues,
    ratioNote: '穿心匝数或变比换算：实际电流 = 电流表读数 × 电流互感器变比（如 100/5，变比为 20）。',
  };
}

/* ------------------------------ 导线连接工艺 ------------------------------ */

export const WIRE_JOINS = [
  {
    id: 'straight',
    title: '单股铜芯线一字形连接',
    scene: '两根同规格单股铜线直接对接延长（如照明线槽内延长接头）',
    steps: [
      { title: '1. 剥削绝缘', text: '用剥线钳剥削两端绝缘层约 50～80 mm（视线径而定），注意刀口不伤线芯、不留下深痕。', points: '剥线长度足够缠绕，线芯光亮无伤。' },
      { title: '2. 交叉互绕（X 形交叉）', text: '将两线芯在离绝缘切口约 3 mm 处交叉成 X 形，互相紧密缠绕 2～3 圈。', points: '交叉点紧贴绝缘端，不能留大间隙。' },
      { title: '3. 各自紧密缠绕', text: '先将一端线芯在另一根线芯上紧密缠绕 5～6 圈（缠绕圈数不少于 5 圈），线匝整齐不重叠；再折回/处理另一端对称缠绕 5～6 圈。', points: '缠绕方向一致、紧密平整，多余线头用钢丝钳平口剪断并钳平。' },
      { title: '4. 检查接头机械强度', text: '双手轻拉两根导线检查接头是否牢固不松脱；观察线芯无散股、无刺头毛刺。', points: '接头电阻应不大于同长度导线电阻，接触电阻小才不发热。' },
      { title: '5. 恢复绝缘（半叠缠包）', text: '先用防水/橡胶自粘带或黄蜡绸布缠绕，再用黑胶布（PVC 绝缘胶带）从完整绝缘层一端开始缠绕：每圈压住上一圈宽度的 1/2（半叠包），往返缠 2 层以上，两端包过原绝缘层边缘 20 mm 以上。', points: '禁止顺一个方向“裸绕不收口”或用手随便拉断胶带留毛头，末端要压紧。' },
    ],
  },
  {
    id: 'tJoint',
    title: '单股铜芯线 T 字形连接（分支连接）',
    scene: '干线不断开或剥开绝缘，支线 T 形搭接（如照明支路分支）',
    steps: [
      { title: '1. 剥削绝缘', text: '干线分支处剥削绝缘约 40 mm（保持干线线芯连续不断开），支线端剥削绝缘约 60 mm。', points: '不得损伤干线内部线芯。' },
      { title: '2. 十字交叉搭接', text: '支线线芯与干线线芯十字交叉垂直搭接（T 形），支线线芯先环绕干线一圈打结/绕紧（形成自锁结），防止拉力直接拉脱。', points: '先打结再缠绕能大大提高机械抗拉强度。' },
      { title: '3. 紧密缠绕 6～8 圈', text: '支线端在干线上沿一个方向紧密缠绕 6～8 圈，使匝间紧贴无缝隙，剪平线头。', points: '若为多股线分支，须用绑线缠绕或压接套管，不能随意拧几圈了事。' },
      { title: '4. 绝缘恢复', text: '从干线一侧完好绝缘层处起绕，用绝缘胶带半叠包至另一侧完好绝缘层外 20 mm，再回包 1～2 层封口。', points: '绝缘带要拉紧压实，包覆严密不透水。' },
    ],
  },
  {
    id: 'multi',
    title: '多股铜芯线压接与绝缘恢复',
    scene: '配电箱/电机多股软线（如 4 mm²～25 mm²）的可靠接续',
    steps: [
      { title: '1. 剥线与清股', text: '用剥线钳剥去绝缘，将多股细铜丝按原绞合方向理顺，不可散股乱丝或剪断部分铜丝。', points: '铜丝氧化严重时先清理或用砂纸轻擦亮。' },
      { title: '2. 穿入合适压接管（或接线鼻）', text: '根据导线截面积选择匹配的连接管（GT 管或铜鼻子），把两根线芯各插入管内一半位置，端头在内壁中点对齐。', points: '严禁用铜丝缠绕代替大截面导线接续。' },
      { title: '3. 压线钳压接', text: '使用六角压模压接钳在指定位置压 2～3 个压坑（先压中间或按规定顺序，压坑深度到位听到钳柄释放声）。', points: '压坑数量与位置符合工艺要求，压接后无松动。' },
      { title: '4. 检查与恢复绝缘', text: '检查压接管无裂纹毛刺，使用绝缘带（先防水胶带后绝缘胶带）半叠包恢复绝缘，恢复后的绝缘强度不低于原导线绝缘水平。', points: '明敷或接线盒内接头优先用端子排/接线帽，避免藏在线管/线槽内。' },
    ],
  },
];

/* ------------------------------ 低压配电柜停送电操作票 ------------------------------ */

export const POWER_TICKETS = {
  off: {
    id: 'off',
    title: '停电检修操作（停电 → 验电 → 接地 → 挂牌）',
    intro: '目标：将配电柜内检修回路安全停电并做好防触电保护。请按正确顺序依次点击下方操作按钮。',
    steps: [
      { id: 'cb-off', title: '断开断路器（空气开关 QF）', detail: '先断开断路器切断负荷电流。断路器有灭弧装置，可带负荷分断。' },
      { id: 'load-qs', title: '拉开负荷侧隔离开关（刀闸 QS2）', detail: '断路器断开后才拉刀闸。先拉负荷侧刀闸：若刀闸触头有问题，也不会误断电源侧母线扩大停电面。' },
      { id: 'src-qs', title: '拉开电源侧隔离开关（刀闸 QS1）', detail: '后拉电源侧隔离开关，使检修回路与带电母线彻底隔离形成明显断开点。' },
      { id: 'verify', title: '验电（先在有电处验证验电器）', detail: '使用电压等级合适且检验合格的验电器，在停电设备进出线各相分别验电，确认确实无电。' },
      { id: 'ground', title: '装设临时接地线（先接接地端，后接导体端）', detail: '验明确无电后立即装设接地线：先将接地端牢固接在接地网/PE 母排上，再用绝缘棒将导体端夹紧在已验电三相导体上。' },
      { id: 'sign', title: '悬挂标示牌并装设遮栏', detail: '在断路器与隔离开关操作手柄上悬挂“禁止合闸，有人工作！”标示牌，装设临时遮栏并上锁。' },
    ],
    wrongReasons: {
      'load-qs': { fatal: true, msg: '严重违章（否决项）：未断断路器就先拉负荷侧刀闸——带负荷拉刀闸会产生强烈电弧，烧毁刀闸并严重灼伤操作人员！必须先断开断路器。' },
      'src-qs': { fatal: true, msg: '严重违章：断路器尚未断开就拉电源侧刀闸属于带负荷拉刀闸；即使断路器已断，停电顺序也应“先负荷侧、后电源侧”。' },
      'verify': { fatal: false, msg: '顺序跳步：隔离开关尚未全部拉开形成明显断开点，不能跳步验电。请按已显示的前一步顺序操作。' },
      'ground': { fatal: true, msg: '致命违章（否决项）：未验电确认无电就装设接地线！若线路意外带电（反送电/漏拉开关），挂地线瞬间即造成三相短路并触电。' },
      'sign': { fatal: false, msg: '防误措施未做完：必须完成验电、装设临时接地线后才能挂标示牌装遮栏，防止突然来电。' },
    },
  },
  on: {
    id: 'on',
    title: '恢复送电操作（拆措施 → 合刀闸 → 合断路器）',
    intro: '检修完毕，清点工具人员并确认接线无误。请按正确顺序恢复送电。',
    steps: [
      { id: 'sign', title: '拆除标示牌、遮栏并清点确认', detail: '确认所有工作人员撤离、工具材料清点完毕、接线端子紧固无误后，拆除标示牌和遮栏。' },
      { id: 'ground', title: '拆除临时接地线（先拆导体端，后拆接地端）', detail: '先拆导体端再拆接地端，顺序与装设相反。若先拆接地端，导体仍接地线而人身触及另一端易发生感应电触电。' },
      { id: 'src-qs', title: '合上电源侧隔离开关（QS1）', detail: '先合电源侧刀闸、后合负荷侧刀闸（与停电顺序相反），使空载变压器/线路先带电。' },
      { id: 'load-qs', title: '合上负荷侧隔离开关（QS2）', detail: '确认断路器仍处于断开位置后，合上负荷侧隔离开关。' },
      { id: 'cb-on', title: '合上断路器（QF）送电并检查', detail: '最后合上断路器恢复送电，观察电压表、电流表指示正常，设备运行无异常声响气味。' },
    ],
    wrongReasons: {
      'cb-on': { fatal: true, msg: '严重违章：带接地线合闸或未断负荷就操作断路器！若临时接地线未拆除就合闸送电，将造成人为三相接地短路事故（否决项）。' },
      'src-qs': { fatal: false, msg: '送电前必须先完成“拆标示牌/遮栏”与“拆临时接地线”，确保无遗留安全措施和人员再合闸。' },
      'load-qs': { fatal: true, msg: '顺序错误：送电应先合电源侧刀闸、后合负荷侧刀闸，且必须先确认断路器处于分闸位置。' },
      'ground': { fatal: true, msg: '顺序错误：接地线未拆除就进行合闸操作会导致带接地线送电短路！' },
    },
  },
};

export function checkTicketStep(ticketId, stepIndex, actionId) {
  const ticket = POWER_TICKETS[ticketId];
  if (!ticket) return { correct: false, done: false, fatal: false, message: '未知操作票' };
  if (stepIndex >= ticket.steps.length) {
    return { correct: false, done: true, fatal: false, message: '本张操作票已全部执行完毕。' };
  }
  const expected = ticket.steps[stepIndex];
  if (expected.id === actionId) {
    const last = stepIndex + 1 >= ticket.steps.length;
    return {
      correct: true,
      done: last,
      fatal: false,
      message: `✔ 第 ${stepIndex + 1} 步正确：${expected.title}——${expected.detail}${last ? '（操作票执行完毕！）' : ''}`,
    };
  }
  const specific = ticket.wrongReasons?.[actionId];
  if (specific) {
    return { correct: false, done: false, fatal: Boolean(specific.fatal), message: specific.msg };
  }
  return {
    correct: false,
    done: false,
    fatal: false,
    message: `顺序不对：当前不应先执行该步骤。请对照“第 ${stepIndex + 1} 步”的要求思考下一步做什么。`,
  };
}

/* ------------------------------ 临时用电系统设置 ------------------------------ */

export function checkTempPower(cfg = {}) {
  const c = {
    tns: true,
    twoLevelLeak: true,
    boxLeakMa: 30,
    oneBoxOneMachine: true,
    peFuse: false,
    nPeJoinAfterMain: false,
    switchBoxDistM: 2.5,
    ...cfg,
  };
  const hazards = [];
  let fatal = false;
  if (!c.tns) hazards.push('未采用 TN-S 接零保护系统：施工现场临时用电必须采用 TN-S（三相五线制），PE 与 N 分开。');
  if (!c.twoLevelLeak) hazards.push('缺少两级漏电保护：临时用电应设“三级配电、两级保护”（总配电箱与开关箱均装漏保，上下级参数协调）。');
  if (Number(c.boxLeakMa) > 30) hazards.push(`开关箱漏电保护器额定动作电流为 ${c.boxLeakMa} mA，超过 30 mA 上限（潮湿、腐蚀等特殊场所应采用 15 mA，动作时间均 ≤0.1s）。`);
  if (!c.oneBoxOneMachine) hazards.push('存在“一闸多机”：违反“一机、一闸、一漏、一箱”规定，每台用电设备必须有各自专用的开关箱。');
  if (c.peFuse) {
    fatal = true;
    hazards.push('【否决项】PE 保护线装设了开关或熔断器：PE 线在任何情况下严禁通过工作电流、严禁装开关或熔断器，否则接地保护随时可能中断。');
  }
  if (c.nPeJoinAfterMain) hazards.push('总配电箱后 N 线与 PE 线再次混接：正常负荷电流分流进 PE 使外壳带电，且漏保剩余电流被抵消造成拒动。');
  if (Number(c.switchBoxDistM) > 3) hazards.push(`开关箱与固定式用电设备水平距离为 ${c.switchBoxDistM} m，超过 3 m 规范上限（应不大于 3 m，便于紧急时就近拉闸）。`);
  return { ok: hazards.length === 0, fatal, hazards };
}

/* ============================== 科目四：应急处置 ============================== */

export const SHOCK_AID_STEPS = [
  { id: 'off', text: '迅速切断电源（拉闸/拔插头/用干燥绝缘物挑开电线），救护者先做好自身绝缘防护' },
  { id: 'call', text: '将触电者移至干燥通风安全处，判断意识、呼吸与颈动脉搏动（不超过 10 秒），同时呼救并拨打 120' },
  { id: 'pos', text: '使触电者仰卧在坚硬平整的地面上，解开衣领腰带保持呼吸道通畅' },
  { id: 'cpr', text: '无自主呼吸心跳（或濒死喘息）立即开始心肺复苏：胸外按压 30 次 + 开放气道人工呼吸 2 次（30:2）' },
  { id: 'eval', text: '每完成 5 个循环（约 2 分钟）检查一次呼吸循环恢复情况，直到专业急救人员到达接替' },
  { id: 'burn', text: '对电烧伤创面用干净无菌敷料覆盖保护，不涂牙膏酱油，处理外伤并持续监护' },
];

export const CPR_TARGET = { minBpm: 100, maxBpm: 120, minDepthCm: 5, maxDepthCm: 6, ratio: '30:2' };

export function evaluateCprTimestamps(timestamps = []) {
  if (!Array.isArray(timestamps) || timestamps.length < 4) {
    return { count: timestamps?.length || 0, bpm: 0, rateOk: false, rhythmOk: false, message: '请至少连续按压 4 次以上，才能计算按压频率。' };
  }
  const intervals = [];
  for (let i = 1; i < timestamps.length; i++) intervals.push(timestamps[i] - timestamps[i - 1]);
  // 用最近 10 个间隔评估当前节奏
  const recent = intervals.slice(-10).filter((d) => d > 0);
  const avg = recent.reduce((a, b) => a + b, 0) / recent.length;
  const bpm = avg > 0 ? Math.round(60000 / avg) : 0;
  const minI = Math.min(...recent);
  const maxI = Math.max(...recent);
  const rhythmOk = recent.length < 2 || maxI / Math.max(1, minI) <= 1.35;
  const rateOk = bpm >= CPR_TARGET.minBpm && bpm <= CPR_TARGET.maxBpm;
  let message = '';
  if (rateOk && rhythmOk) message = `频率 ${bpm} 次/分，节奏均匀，符合 100～120 次/分 标准！记得深度 5～6 cm、按压与放松时间相等。`;
  else if (bpm < CPR_TARGET.minBpm) message = `当前频率约 ${bpm} 次/分，偏慢！应加快到 100～120 次/分（约每秒按 2 下）。`;
  else message = `当前频率约 ${bpm} 次/分，过快！超过 120 次/分会使按压深度不足、回心血量不够，请放慢到 100～120 次/分。`;
  if (rateOk && !rhythmOk) message += '（节奏忽快忽慢，尽量保持间隔均匀。）';
  return { count: timestamps.length, bpm, rateOk, rhythmOk, message };
}

export const EXTINGUISHERS = [
  { id: 'water', name: '清水灭火器', short: '水', note: '冷却灭火；导电！' },
  { id: 'foam', name: '泡沫灭火器', short: '泡沫', note: '覆盖隔离；含水导电！' },
  { id: 'dry', name: '磷酸铵盐干粉灭火器', short: '干粉', note: '化学抑制，适用广' },
  { id: 'co2', name: '二氧化碳灭火器', short: 'CO₂', note: '窒息降温，绝缘洁净' },
];

export const EXTINGUISHER_CASES = [
  {
    id: 'cabinet',
    scene: '配电室内正在带电运行的配电柜内部突然冒烟起火，距离电源总闸约 8 米且烟雾较大，第一时间的灭火器材选择？',
    best: 'co2',
    alsoOk: ['dry'],
    forbidden: ['water', 'foam'],
    explain: '首选二氧化碳灭火器（绝缘性能好、不污损电气设备、不留残渣）；干粉灭火器也可用于带电灭火。严禁水和泡沫！注意二氧化碳灭火器要手握喇叭筒的金属手柄/支架，防冻伤，室内用后要防二氧化碳窒息通风。能安全切断电源时应先断电。',
  },
  {
    id: 'oil',
    scene: '施工现场柴油桶附近泄漏的柴油着火，形成一片约 1 平方米的油类液面火灾。',
    best: 'dry',
    alsoOk: ['foam'],
    forbidden: ['water'],
    explain: 'B 类（液体）火灾可用干粉或泡沫灭火器。严禁直接用水喷射：油比水轻，水沉在油底并把燃烧的油冲溅扩散，使火势蔓延！站在上风方向，喷嘴对准火焰根部扫射。',
  },
  {
    id: 'server',
    scene: '已切断电源的精密控制室/机房内，PLC 控制柜和纸质资料局部起火。',
    best: 'co2',
    alsoOk: [],
    forbidden: ['water', 'foam'],
    explain: '已断电的精密电子设备火灾首选二氧化碳灭火器：灭火后气化挥发，无残留、不腐蚀电路板、不污损设备。干粉灭火后残留粉末会腐蚀精密元件，非迫不得已慎用。',
  },
  {
    id: 'wood',
    scene: '木材加工车间外一堆木屑、纸箱着火（普通 A 类固体物质火灾，周围无带电设备）。',
    best: 'water',
    alsoOk: ['foam', 'dry'],
    forbidden: [],
    explain: '普通固体物质（A 类）火灾用水基灭火器冷却效果最好、性价比最高，泡沫或干粉也可扑灭。先确认周边无带电线路裸露。',
  },
];

export function checkExtinguisher(caseId, agentId) {
  const c = EXTINGUISHER_CASES.find((x) => x.id === caseId);
  if (!c) return { level: 'warn', message: '未找到场景' };
  const agent = EXTINGUISHERS.find((a) => a.id === agentId);
  if (c.forbidden.includes(agentId)) {
    return {
      level: 'danger',
      correct: false,
      message: `✘ 危险选择（${agent?.short}）！${c.explain}`,
    };
  }
  if (agentId === c.best || c.alsoOk.includes(agentId)) {
    const bestTag = agentId === c.best ? '最佳选择' : '可选器材（非本场最优先）';
    return {
      level: agentId === c.best ? 'pass' : 'warn',
      correct: true,
      message: `✔ ${bestTag}。${c.explain}`,
    };
  }
  return { level: 'warn', correct: false, message: `该器材不是本场推荐选择。${c.explain}` };
}

export const EXTINGUISHER_STEPS = [
  { key: '提', text: '提起灭火器迅速奔赴火场（检查压力表指针在绿区、铅封完好）' },
  { key: '拔', text: '拔掉保险销（一手握压把根部，一手拉出铅封保险销）' },
  { key: '握', text: '握住喷管前端喷嘴（站在上风方向，距火源约 2～3 米安全距离；CO₂ 握喇叭筒手柄）' },
  { key: '压', text: '压下压把对准火焰根部左右扫射，由近及远直至火焰全部熄灭（防止复燃）' },
];
