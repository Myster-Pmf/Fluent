import { uploadFile } from '@huggingface/hub';

export async function uploadAudioToHF(
  repoId: string,
  filename: string,
  blob: Blob | File,
  token: string
) {
  const result = await uploadFile({
    repo: { type: 'dataset', name: repoId },
    credentials: { accessToken: token },
    file: { path: filename, content: blob },
  });
  return result;
}

export function getHuggingFaceUrl(repoId: string, filename: string) {
  // Ensure repoId is well-formed like USERNAME/REPONAME
  return `https://huggingface.co/datasets/${repoId}/resolve/main/${filename}`;
}
