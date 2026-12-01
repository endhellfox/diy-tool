import os
import sys
import subprocess
from openai import OpenAI

# ==========================================
# ⚠️ 请在这里填入你的 API Key 和 Blender 的安装路径
# ==========================================
API_KEY = ""YOUR_API_KEY""
# 默认 Blender 路径，如果你的版本不同，请找到 blende.exe 的真实路径替换
BLENDER_PATH = r"D:\Steam\steamapps\common\Blender\blender.exe"
EXPORT_DIR = r"C:/Users/25821/Desktop/diytool/nl-avatar-forge/assets/parts"

client = OpenAI(api_key=API_KEY, base_url="https://api.deepseek.com")

def generate_part(part_name, file_name):
    print(f"🧠 正在呼叫 DeepSeek 设计【{part_name}】...")
    
    SYSTEM_PROMPT = f"""
    你是一个精通 Blender Python API 的 3D 开发者。
    请写一段 Blender Python 脚本，用来生成一个【{part_name}】的 3D 模型。
    要求：
    1. 清除场景中的默认物体。
    2. 使用基础几何体（圆柱体、球体、圆锥等）拼接出形状。
    3. 模型尽量居中，尺寸不要太大（大概在 1-2 个 Blender 单位内）。
    4. 将所有的零件合并（Join）成一个单一的网格（Mesh），并命名为 "{part_name}"。
    5. 最后将生成的模型导出为 GLB 格式，路径必须严格为 "{EXPORT_DIR}/{file_name}.glb"。
    6. 只输出可以直接在 Blender 中运行的 Python 代码，绝对不要包含 ```python 这样的 markdown 标记，也不要任何解释文字。
    """

    resp = client.chat.completions.create(
        model="deepseek-chat",
        messages=[{"role": "system", "content": SYSTEM_PROMPT}],
        max_tokens=2000,
    )
    
    code = resp.choices[0].message.content.strip()
    
    # 清理 AI 可能会多输出的 markdown 符号
    if code.startswith("```python"): code = code[9:]
    if code.startswith("```"): code = code[3:]
    if code.endswith("```"): code = code[:-3]
    
    script_path = f"temp_{file_name}.py"
    with open(script_path, "w", encoding="utf-8") as f:
        f.write(code)
        
    print(f"✅ 代码生成完毕！正在自动调用 Blender 后台生成模型...")
    
    # 自动调用 Blender 无头模式 (-b 表示后台运行, -P 表示执行 Python 脚本)
    try:
        result = subprocess.run(
            [BLENDER_PATH, "-b", "-P", script_path],
            capture_output=True, text=True
        )
        if result.returncode == 0:
            print(f"🎉 成功！【{part_name}】已生成并导出到 assets/parts/{file_name}.glb")
        else:
            print(f"❌ Blender 运行报错：\n{result.stderr}")
    except FileNotFoundError:
        print(f"❌ 找不到 Blender.exe！请检查代码里的 BLENDER_PATH 路径是否正确。")
    
    # 删掉临时生成的脚本
    if os.path.exists(script_path):
        os.remove(script_path)

# ==========================================
# 🚀 这里是主程序入口
# ==========================================
if __name__ == "__main__":
    # 如果终端输入了参数，比如 python gen_blender_part.py "天使光环" "halo"
    if len(sys.argv) >= 3:
        part_name = sys.argv[1]
        file_name = sys.argv[2]
        generate_part(part_name, file_name)
    else:
        print("用法: python gen_blender_part.py <部件中文名> <英文文件名>")
        print("示例: python gen_blender_part.py 天使光环 halo")
        
        # 如果你什么都不传，它默认生成一个光环
        generate_part("天使光环", "halo")