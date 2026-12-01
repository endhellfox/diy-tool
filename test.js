import { textToSpec } from './nl_engine.js';

const spec = textToSpec('帮我捏一个纤薄但是胸很丰满的二次元少女');
console.log('解析结果：');
console.log(JSON.stringify(spec, null, 2));