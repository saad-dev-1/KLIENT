import api from './axios';
import { downloadFromApi } from '../utils/download';

export const attachmentsApi = {
  list: (projectId) => api.get(`/projects/${projectId}/attachments`).then((r) => r.data),

  upload: (projectId, file, onProgress) => {
    const formData = new FormData();
    formData.append('file', file);

    return api
      .post(`/projects/${projectId}/attachments`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (onProgress && event.total) {
            onProgress(Math.round((event.loaded * 100) / event.total));
          }
        },
      })
      .then((r) => r.data);
  },

  delete: (attachmentId) => api.delete(`/attachments/${attachmentId}`).then((r) => r.data),

  /** Sends the Bearer token, so files of private projects download too. */
  download: (file) => downloadFromApi(`/attachments/${file.id}/download`, file.name),
};
