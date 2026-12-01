# prepare/gen_rules.py
import json
from openai import OpenAI

# 👇 这里换成你刚才复制的 API Key
client = OpenAI(
    api_key="YOUR_API_KEY", 
    base_url="https://api.deepseek.com",
)

SYSTEM_PROMPT = """
你是一个参数映射规则生成器。根据下面的 CharacterSpec 字段，生成一个
"自然语言 → 参数值" 的映射规则 json。

要求：
1. 顶层 key 是字段路径，如 "body.proportions.bust"。
2. 每个字段包含 "keywords"（中英文关键词数组）和 "values"（关键词 → 代表值的映射）。
3. 数值字段给 0-1 之间的代表值；枚举字段给枚举字符串。
4. 覆盖字段：build, bust, waist, hip_width, leg_length, shoulder_width,
   eyes.shape, eyes.size, eyebrows.shape, mouth.fullness, cheeks.fat,
   ears.elf_factor, hair.style, hair.length, tail.type, tail.enabled。
5. 只输出 json。

json 输出结构示例：
{
  "body.proportions.bust": {
    "keywords": ["丰满", "busty", "平胸"],
    "values": {"丰满": 0.75, "busty": 0.75, "平胸": 0.15, "纤薄": 0.30}
  }
}
"""

print("正在呼叫 DeepSeek 生成规则，请稍候...")
resp = client.chat.completions.create(
    model="deepseek-chat",
    messages=[
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": "请生成完整的映射规则 json。"},
    ],
    response_format={"type": "json_object"},
    max_tokens=4000,
)

rules = json.loads(resp.choices[0].message.content)

# 将生成的规则保存到项目根目录
with open("../nl_rules.json", "w", encoding="utf-8") as f:
    json.dump(rules, f, ensure_ascii=False, indent=2)

print(f"成功！共生成 {len(rules)} 条规则，已保存为 nl_rules.json")