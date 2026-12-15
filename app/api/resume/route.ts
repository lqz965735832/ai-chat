import { PDFParse } from 'pdf-parse';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_TEXT_LENGTH = 50000;

export async function POST(req: Request) {
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return new Response('上传失败，请选择有效的 PDF 文件。', { status: 400 });
  }

  const file = formData.get('file');
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith('.pdf')) {
    return new Response('请选择 PDF 文件。', { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    return new Response('PDF 文件不能为空，且不能超过 5 MB。', { status: 400 });
  }

  const data = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(data.subarray(0, 5)) !== '%PDF-') {
    return new Response('文件不是有效的 PDF。', { status: 400 });
  }

  const parser = new PDFParse({ data });
  try {
    const result = await parser.getText();
    const text = result.pages.map((page) => page.text).join('\n').trim();
    if (!text) {
      return new Response('PDF 中没有可提取的文字；扫描件暂不支持，请上传文字版 PDF。', { status: 400 });
    }
    if (text.length > MAX_TEXT_LENGTH) {
      return new Response('简历文字过长，请上传不超过 50000 字符的 PDF。', { status: 400 });
    }
    return Response.json({ text });
  } catch (error) {
    console.error('PDF 解析失败:', error);
    return new Response('无法读取 PDF，请确认文件未损坏或加密。', { status: 400 });
  } finally {
    await parser.destroy();
  }
}
