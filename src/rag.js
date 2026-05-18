import { OllamaEmbeddings } from '@langchain/ollama';
import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { supabase } from './supabase';
import * as pdfjsLib from 'pdfjs-dist';

import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const embeddings = new OllamaEmbeddings({
  model: 'nomic-embed-text',
  baseUrl: 'http://localhost:11434'
});

export const embedDocument = async (file) => {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map(item => item.str).join(' ');
    fullText += pageText + '\n';
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 50
  });

  const chunks = await splitter.createDocuments(
    [fullText],
    [{ document_name: file.name }]
  );

  await SupabaseVectorStore.fromDocuments(chunks, embeddings, {
    client: supabase,
    tableName: 'document_chunks',
    queryName: 'match_documents'
  });

  return chunks.length;
};

export const searchDocuments = async (question) => {
  const vectorStore = new SupabaseVectorStore(embeddings, {
    client: supabase,
    tableName: 'document_chunks',
    queryName: 'match_documents'
  });

  const results = await vectorStore.similaritySearch(question, 5);
  return results.map(r => r.pageContent).join('\n\n');
};