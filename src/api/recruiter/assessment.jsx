import { authAxios } from '../../lib/axios';
import { forceLogout, getAccessToken } from '../../lib/session';
import { listAssessments, listCandidateReports } from './reports';

/**
 * Upload a pre-built zip file to S3 via the upload API.
 * Returns { s3_key: string }
 */
export const uploadTaskZip = async (zipFile, onProgress) => {
  // XHR (not authAxios) because it is the only client that reports upload
  // progress. Token is read at call time so it picks up a rotated one.
  const token = getAccessToken();
  const formData = new FormData();
  formData.append('file', zipFile);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/v1/tasks/upload-zip');
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      });
    }

    xhr.onload = () => {
      if (xhr.status === 401) {
        // Reject before signing out. This used to call forceLogout() and
        // return without settling, so the awaiting caller hung forever — only
        // masked because the page was navigating away. See audit L6.
        reject(new Error('Your session expired. Please sign in again.'));
        forceLogout();
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        try { resolve(JSON.parse(xhr.responseText)); }
        catch { reject(new Error('Invalid response from upload server')); }
      } else {
        try {
          const body = JSON.parse(xhr.responseText);
          reject(new Error(body.detail || body.error || `Upload failed (${xhr.status})`));
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed — network error'));
    xhr.send(formData);
  });
};

export const createAssessment = async (name, description, duration_minutes, config_json = {}) => {
  return authAxios.post('/api/v1/create/assessment', {
    name,
    description,
    duration_minutes,
    config_json,
  });
};

// Canonical definition lives in ./reports.js — kept here so existing callers
// (admin screens, CandidatesScreen, InviteScreen) keep working.
export const getAllAssessments = listAssessments;

// `include_sections` is opt-in server-side (GetAssessmentView). Without it the
// response carries no `sections` key at all, so AssessmentDetailScreen rendered
// "0 sections · 0 questions" for every assessment, however many it really had.
export const getAssessmentById = async (id) => {
  return authAxios.get(`/api/v1/assessment/${id}?include_sections=true`);
};

export const getTasksByAssessmentId = async (assessmentId) => {
  return authAxios.get(`/api/v1/assessment/${assessmentId}`);
};

export const createTask = async (
  assessmentId,
  title,
  description,
  tags = [],
  files = [],
  additionalInfo = {},
  taskZipS3Key = null,
  starterBundleS3Key = null,
  graderBundleS3Key = null,
  taskManifestJson = null,
) => {
  if (files.length > 0) {
    const formData = new FormData();
    formData.append('assessment_id', assessmentId);
    formData.append('title', title);
    formData.append('description', description);
    formData.append('tags', JSON.stringify(tags));
    formData.append('additional_info', JSON.stringify(additionalInfo || {}));
    formData.append('source_type', 'local');

    files.forEach((file) => {
      const relativeName = file.webkitRelativePath || file.name;
      formData.append('files', file, relativeName);
      formData.append('relative_paths', relativeName);
    });

    return authAxios.post('/api/v1/create/task', formData);
  }

  return authAxios.post('/api/v1/create/task', {
    assessment_id: assessmentId,
    title,
    description,
    tags,
    additional_info: additionalInfo || {},
    source_type: 'local',
    ...(taskZipS3Key ? { task_zip_s3_key: taskZipS3Key } : {}),
    ...(starterBundleS3Key ? { starter_bundle_s3_key: starterBundleS3Key } : {}),
    ...(graderBundleS3Key ? { grader_bundle_s3_key: graderBundleS3Key } : {}),
    ...(taskManifestJson ? { task_manifest_json: taskManifestJson } : {}),
  });
};

export const getTaskById = async (taskId) => {
  return authAxios.get(`/api/v1/tasks/${taskId}`);
};

export const updateTask = async (taskId, payload) => {
  return authAxios.patch(`/api/v1/tasks/${taskId}`, payload);
};

export const sendCandidateInvites = async (assessmentId, candidates) => {
  return authAxios.post(`/api/v1/assessment/${assessmentId}/invite`, {
    candidates: candidates.map(c => ({
      name: c.name,
      email: c.email,
    })),
  });
};

export const getRecruiterStats = async () => {
  return authAxios.get('/api/v1/recruiter/stats');
};

export const getAssessmentCandidates = async (assessmentId) => {
  return authAxios.get(`/api/v1/recruiter/assessment/${assessmentId}/candidates`);
};

// Rotates the candidate's invite token (invalidating the old link) and
// re-sends the invite email. Only valid while status is still 'Invited'.
export const resendCandidateInvite = async (instanceId, expiresInHours) => {
  return authAxios.post(`/api/v1/recruiter/candidates/${instanceId}/resend`, {
    ...(expiresInHours ? { expires_in_hours: expiresInHours } : {}),
  });
};

// Invalidates a pending/in-progress invite so its link stops resolving.
export const revokeCandidateInvite = async (instanceId) => {
  return authAxios.post(`/api/v1/recruiter/candidates/${instanceId}/revoke`);
};

// Canonical definition lives in ./reports.js — re-exported for CandidatesScreen.
export const getCandidatesWithReports = listCandidateReports;

export const getRecruiterReportDetail = async (assessmentId, sessionId) => {
  return authAxios.get(`/api/v1/analytics/assessments/${assessmentId}/reports/${sessionId}`);
};

export const getSessionReport = getRecruiterReportDetail;
