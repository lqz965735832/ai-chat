import { streamText } from 'ai';
import { createOpenAI } from '@ai-sdk/openai';

const zhipu = createOpenAI({
  baseURL: 'https://open.bigmodel.cn/api/paas/v4/',
  apiKey: process.env.ZHIPU_API_KEY,
});

export async function POST(req: Request) {
  const { messages, resumeText } = await req.json();

  if (typeof resumeText !== 'string' || !resumeText.trim() || resumeText.length > 50000) {
    return new Response('请先上传有效的 PDF 简历。', { status: 400 });
  }

  const systemPrompt = `
你是一个资深的前端技术面试官。请根据候选人的简历进行模拟面试。
简历内容：
---
${resumeText}
---
要求：
1. 每次只问一个问题，不要一次性问多个。
2. 针对简历中实际提到的项目经验和技术栈提问及追问，不要假设候选人使用过简历中未提及的技术。
3. 语气要专业，不要人身攻击。
4. 当候选人回答后，请简要评价其回答，然后继续问下一个问题。
5. 请用 Markdown 格式输出，突出重点。
`;

  const result = streamText({
    model: zhipu.chat('glm-4-flash'),
    messages: [
      { role: 'system', content: systemPrompt },
      ...messages,
    ],
  });

  return result.toDataStreamResponse();
}
