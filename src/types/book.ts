export interface KDPSize {
  id: string;
  label: string;
  widthIn: number;
  heightIn: number;
  popular?: boolean;
  landscape?: boolean;
}

export type ChapterType =
  | 'title-page'
  | 'copyright'
  | 'dedication'
  | 'toc'
  | 'intro'
  | 'chapter'
  | 'recipe-page'
  | 'appendix'
  | 'glossary'
  | 'bibliography';

export interface TOCEntry {
  id: string;
  type: ChapterType;
  title: string;
}

export interface Chapter {
  id: string;
  type: ChapterType;
  title: string;
  content: string;
  order: number;
}

export interface TOCItem {
  id: string;
  level: 1 | 2;
  text: string;
  chapterId: string;
  pageEstimate: number;
}

export interface BookBrief {
  title: string;
  subtitle: string;
  author: string;
  genre: string;
  description: string;
  targetAudience: string;
  chapterTitles: string[];
}
