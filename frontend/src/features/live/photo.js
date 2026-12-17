// Shrink a phone photo before upload: phone cameras give 3-8 MB, the API takes under 4 MB,
// and 1600 px is plenty to read handwriting. Returns base64 JPEG without the data: prefix.
const MAX_SIDE = 1600;
const QUALITY = 0.85;

export async function photoToJpegBase64(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", QUALITY).split(",")[1];
}
