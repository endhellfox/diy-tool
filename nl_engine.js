// nl_engine.js — 纯本地解析，零 Token
import rules from "./nl_rules.json" with { type: "json" };

// 辅助函数：将形如 "body.proportions.bust" 的路径转化为嵌套对象
function deepSet(obj, path, value) {
  const keys = path.split(".");
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    cur[keys[i]] = cur[keys[i]] || {};
    cur = cur[keys[i]];
  }
  cur[keys[keys.length - 1]] = value;
}

/**
 * 核心函数：把用户输入的文字，变成参数对象
 * @param {string} input 用户输入的文字，如 "清冷系，大胸，银灰长直发"
 * @param {object} baseSpec 基础参数（可选）
 */
export function textToSpec(input, baseSpec = {}) {
  const text = input.toLowerCase(); // 转小写方便匹配英文
  const hits = [];

  // 1. 遍历我们生成的规则字典
  for (const [path, rule] of Object.entries(rules)) {
    for (const [keyword, value] of Object.entries(rule.values || {})) {
      // 如果用户输入里包含这个关键词
      if (text.includes(keyword.toLowerCase())) {
        hits.push({ path, value, len: keyword.length });
      }
    }
  }

  // 2. 按关键词长度降序排序（长词优先，防止“大胸”被“胸”覆盖）
  hits.sort((a, b) => b.len - a.len);

  // 3. 将命中的值填入 spec 对象
  const spec = JSON.parse(JSON.stringify(baseSpec));
  const applied = new Set();

  for (const hit of hits) {
    if (applied.has(hit.path)) continue; // 同一个属性，只取最长/最精确的那个词
    deepSet(spec, hit.path, hit.value);
    applied.add(hit.path);
  }

  return spec;
}