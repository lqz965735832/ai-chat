'use client';

import { Suspense, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useChat } from 'ai/react';
import ReactMarkdown from 'react-markdown';

function ChatInner() {
  const [resumeText, setResumeText] = useState('');
  const [resumeName, setResumeName] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploading, setUploading] = useState(false);
  const { messages, setMessages, input, setInput, handleInputChange, handleSubmit, isLoading, error } = useChat({
    id: 'my-chat',
    body: { resumeText },
  });

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = '';
    setResumeText('');
    setResumeName('');
    setUploadError('');
    setMessages([]);
    setInput('');
    setUploading(true);

    try {
      const data = new FormData();
      data.append('file', file);
      const response = await fetch('/api/resume', { method: 'POST', body: data });
      if (!response.ok) {
        throw new Error(await response.text());
      }
      const result: { text: string } = await response.json();
      setResumeText(result.text);
      setResumeName(file.name);
    } catch (uploadError) {
      setUploadError(uploadError instanceof Error ? uploadError.message : '上传失败，请重试。');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen max-w-2xl mx-auto p-4">
      <h1 className="text-xl font-bold mb-4">AI 简历模拟面试官</h1>
      <label className="text-sm mb-2">
        选择 PDF 简历（最大 5 MB）：
        <input
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChange}
          disabled={uploading || isLoading}
          className="block mt-2"
        />
      </label>
      <p className="text-sm text-gray-500 mb-2">简历文字会在对话时发送给智谱 AI，请勿上传不愿分享的信息。</p>
      <p className="text-sm text-gray-500 mb-4" aria-live="polite">
        {uploading ? '正在读取简历…' : resumeName ? `已读取：${resumeName}。发送“开始面试”进入实战。` : '请先上传文字版 PDF 简历。'}
      </p>
      {resumeText && (
        <details className="text-sm mb-4">
          <summary className="cursor-pointer">查看提取的简历文字</summary>
          <pre className="whitespace-pre-wrap break-words max-h-40 overflow-y-auto mt-2">{resumeText}</pre>
        </details>
      )}
      {uploadError && <p role="alert" className="text-sm text-red-600 mb-4">{uploadError}</p>}
      {error && <p role="alert" className="text-sm text-red-600 mb-4">对话失败：{error.message}</p>}

      <div className="flex-1 overflow-y-auto space-y-4 mb-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3 rounded-lg ${m.role === 'user'
              ? 'bg-blue-100 ml-auto max-w-[80%]'
              : 'bg-gray-100 mr-auto max-w-[80%]'
              }`}
          >
            <div className="text-sm font-semibold mb-1">
              {m.role === 'user' ? '你' : 'AI'}
            </div>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown>{m.content}</ReactMarkdown>
            </div>
          </div>
        ))}
        {isLoading && <div className="text-gray-400">AI 正在思考...</div>}
      </div>

      <form onSubmit={(event) => {
        if (!resumeText || uploading) {
          event.preventDefault();
          return;
        }
        handleSubmit(event);
      }} className="flex gap-2">
        <input
          value={input}
          onChange={handleInputChange}
          disabled={!resumeText || uploading || isLoading}
          placeholder="输入你的回答，或者发送“开始面试”..."
          className="flex-1 border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={!resumeText || uploading || isLoading}
          className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50"
        >
          发送
        </button>
      </form>
    </div>
  );
}

export default function Chat() {
  return (
    <Suspense fallback={<div className="p-4">加载中...</div>}>
      <ChatInner />
    </Suspense>
  );
}