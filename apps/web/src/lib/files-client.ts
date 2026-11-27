export interface UploadedFileRecord {
  id: string;
  name: string;
  mimeType: string;
  byteSize: number;
  purpose: 'material' | 'submission' | 'general';
  createdAt: string;
}

export interface CourseMaterial {
  id: string;
  unit: { id: string; title: string; state: string } | null;
  title: string;
  description: string;
  kind: 'file' | 'link';
  file: { id: string; name: string; mimeType: string; byteSize: number } | null;
  externalUrl: string | null;
  state: 'draft' | 'published';
  position: number;
  createdAt: string;
  updatedAt: string;
}

export function fileDownloadUrl(courseId: string, fileId: string): string {
  return `/api/v1/courses/${courseId}/files/${fileId}/download`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`;
  return `${Math.round(bytes / (1024 * 102.4)) / 10} MB`;
}

export function uploadCourseFile(
  courseId: string,
  file: File,
  purpose: 'material' | 'submission' | 'general',
  onProgress?: (percent: number) => void,
): Promise<UploadedFileRecord> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/v1/courses/${courseId}/files`);
    xhr.withCredentials = true;
    xhr.setRequestHeader('Content-Type', 'application/octet-stream');
    xhr.setRequestHeader('X-Auluniva-Client', 'web');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.setRequestHeader('X-File-Purpose', purpose);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as UploadedFileRecord);
        } catch {
          reject(new Error('Respuesta de subida inválida.'));
        }
      } else {
        let message = `HTTP ${xhr.status}`;
        try {
          const parsed = JSON.parse(xhr.responseText) as { message?: string };
          if (parsed?.message) message = parsed.message;
        } catch {}
        reject(new Error(message));
      }
    };
    xhr.onerror = () => reject(new Error('Error de red al subir el archivo.'));
    xhr.send(file);
  });
}

export async function listCourseMaterials(
  courseId: string,
  publishedOnly = false,
  signal?: AbortSignal,
): Promise<{ materials: CourseMaterial[] }> {
  const res = await fetch(
    `/api/v1/courses/${courseId}/materials${publishedOnly ? '?publishedOnly=true' : ''}`,
    { cache: 'no-store', credentials: 'same-origin', signal },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as { materials: CourseMaterial[] };
}

export async function createCourseMaterial(
  courseId: string,
  payload: {
    title: string;
    description: string;
    kind: 'file' | 'link';
    unitId: string | null;
    fileId?: string;
    externalUrl?: string;
    state: 'draft' | 'published';
  },
): Promise<CourseMaterial> {
  const res = await fetch(`/api/v1/courses/${courseId}/materials`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const parsed = (await res.json()) as { message?: string };
      if (parsed?.message) message = parsed.message;
    } catch {}
    throw new Error(message);
  }
  return (await res.json()) as CourseMaterial;
}

export async function updateCourseMaterialState(
  courseId: string,
  materialId: string,
  state: 'draft' | 'published',
): Promise<void> {
  const res = await fetch(`/api/v1/courses/${courseId}/materials/${materialId}`, {
    method: 'PATCH',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
    body: JSON.stringify({ state }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function deleteCourseMaterial(courseId: string, materialId: string): Promise<void> {
  const res = await fetch(`/api/v1/courses/${courseId}/materials/${materialId}`, {
    method: 'DELETE',
    credentials: 'same-origin',
    headers: { 'X-Auluniva-Client': 'web' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export async function listSubmissionAttachments(
  courseId: string,
  assignmentId: string,
  submissionId: string,
  signal?: AbortSignal,
): Promise<{ frozen: boolean; attachments: UploadedFileRecord[] }> {
  const res = await fetch(
    `/api/v1/courses/${courseId}/assignments/${assignmentId}/submissions/${submissionId}/attachments`,
    { cache: 'no-store', credentials: 'same-origin', signal },
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as { frozen: boolean; attachments: UploadedFileRecord[] };
}

export async function setSubmissionAttachments(
  courseId: string,
  assignmentId: string,
  submissionId: string,
  fileIds: string[],
): Promise<{ frozen: boolean; attachments: UploadedFileRecord[] }> {
  const res = await fetch(
    `/api/v1/courses/${courseId}/assignments/${assignmentId}/submissions/${submissionId}/attachments`,
    {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Auluniva-Client': 'web' },
      body: JSON.stringify({ fileIds }),
    },
  );
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const parsed = (await res.json()) as { message?: string };
      if (parsed?.message) message = parsed.message;
    } catch {}
    throw new Error(message);
  }
  return (await res.json()) as { frozen: boolean; attachments: UploadedFileRecord[] };
}
