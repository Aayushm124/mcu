import { readGlobe } from './globeFile.js';

onmessage = async ({ data }) => {
  try {
    const globe = await readGlobe(data);
    const arrays = Object.values(globe).filter((x) => ArrayBuffer.isView(x));
    postMessage({ globe }, [...new Set(arrays.map((a) => a.buffer))]);
  } catch (err) {
    postMessage({ error: String(err) });
  }
};
