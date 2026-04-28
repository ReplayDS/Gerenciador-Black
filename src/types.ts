export interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  mtime: string;
}

export interface FileContent {
  content: string;
}

export type ViewMode = 'list' | 'grid';
