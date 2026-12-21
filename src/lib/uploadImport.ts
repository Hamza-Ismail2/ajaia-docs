type Imported = { id: string; title: string };

/**
 * Uploads a file for import. Uses XMLHttpRequest because fetch can't report
 * upload progress. `onProgress` gets the share sent so far, from 0 to 1.
 */
export function uploadImport(
  file: File,
  onProgress: (sent: number) => void,
): Promise<Imported> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/import");
    request.responseType = "json";
    request.upload.onprogress = ({ loaded, total }) => onProgress(loaded / total);
    request.upload.onload = () => onProgress(1);
    request.onerror = () =>
      reject(new Error("Can't reach the server. Check your connection."));
    request.onload = () => {
      if (request.status === 201) resolve(request.response as Imported);
      else {
        const message = request.response?.error;
        reject(new Error(message ?? "Something went wrong. Try again."));
      }
    };

    const form = new FormData();
    form.append("file", file);
    request.send(form);
  });
}
