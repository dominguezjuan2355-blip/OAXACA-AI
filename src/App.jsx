import { useEffect, useRef, useState } from 'react';
import { Aperture, AudioLines, Captions, Clapperboard, Download, Film, FolderOpen, Gauge, ImagePlus, Languages, Layers3, Scissors, Sparkles, Upload, WandSparkles, X, Pause, Plus, Trash2, FileText, ChevronUp, ChevronDown, Copy } from 'lucide-react';

const tools = [
  { id: 'cut', label: 'Cortar video', icon: Scissors, note: 'Recorta un fragmento y expórtalo como WebM.' },
  { id: 'captions', label: 'Subtítulos', icon: Captions, note: 'Crea subtítulos manuales, importa SRT y expórtalos para compartir.' },
  { id: 'audio', label: 'Mejorar audio', icon: AudioLines, note: 'Procesamiento de audio: próximamente.' },
  { id: 'remove', label: 'Quitar letras', icon: WandSparkles, note: 'Usa el control Quitar letras del video para cubrir con desenfoque una zona del fotograma.' },
  { id: 'translate', label: 'Traducir', icon: Languages, note: 'Traducción local: próximamente.' },
  { id: 'enhance', label: 'Mejorar calidad', icon: Gauge, note: 'Mejora de video: próximamente.' }
];

const fmt = (n) => Number.isFinite(n) ? new Date(n * 1000).toISOString().slice(14, 19) : '00:00';
const stamp = (seconds) => {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, milli = ms % 1000;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')},${String(milli).padStart(3,'0')}`;
};
const parseStamp = (value) => {
  const match = value.trim().match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/);
  if (!match) return NaN;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4].padEnd(3,'0')) / 1000;
};
function parseSrt(source) {
  const blocks = source.replace(/^\uFEFF/, '').trim().split(/\r?\n\s*\r?\n/);
  const result = [];
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    const timeLine = lines.findIndex(line => line.includes('-->'));
    if (timeLine < 0) continue;
    const [from, to] = lines[timeLine].split('-->').map(part => part.trim().split(/\s+/)[0]);
    const start = parseStamp(from), end = parseStamp(to);
    const text = lines.slice(timeLine + 1).join('\n').trim();
    if (Number.isFinite(start) && Number.isFinite(end) && end > start && text) result.push({ id: crypto.randomUUID(), start, end, text });
  }
  return result.sort((a,b) => a.start - b.start);
}

export default function App() {
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  const [clipQueue, setClipQueue] = useState([]);
  const [selectedClipId, setSelectedClipId] = useState(null);
  const clipQueueRef = useRef([]);
  const [activeTool, setActiveTool] = useState('cut');
  const [message, setMessage] = useState('Tus archivos se procesan localmente en esta primera versión.');
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [downloadReadyUrl, setDownloadReadyUrl] = useState('');
  const [downloadReadyName, setDownloadReadyName] = useState('oaxaca-ai-editado.webm');
  const [playing, setPlaying] = useState(false);
  const [subtitles, setSubtitles] = useState([]);
  const [subtitleText, setSubtitleText] = useState('');
  const [subtitleStart, setSubtitleStart] = useState(0);
  const [subtitleEnd, setSubtitleEnd] = useState(3);
  const [currentTime, setCurrentTime] = useState(0);
  const [overlayText, setOverlayText] = useState('');
  const [overlayPosition, setOverlayPosition] = useState('top');
  const [volume, setVolume] = useState(1);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [aspectRatio, setAspectRatio] = useState('original');
  const [muted, setMuted] = useState(false);
  const [mirror, setMirror] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [musicFile, setMusicFile] = useState(null);
  const [musicUrl, setMusicUrl] = useState('');
  const [musicVolume, setMusicVolume] = useState(0.35);
  const [textMaskEnabled, setTextMaskEnabled] = useState(false);
  const [maskX, setMaskX] = useState(5);
  const [maskY, setMaskY] = useState(78);
  const [maskWidth, setMaskWidth] = useState(90);
  const [maskHeight, setMaskHeight] = useState(16);
  const [maskBlur, setMaskBlur] = useState(14);
  const musicInputRef = useRef(null);
  const musicAudioRef = useRef(null);
  const projectRef = useRef(null);
  const frameRef = useRef(0);
  const inputRef = useRef(null);
  const srtRef = useRef(null);
  const videoRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => { if (videoRef.current) videoRef.current.muted = muted; }, [muted]);

  useEffect(() => () => {
    const uniqueUrls = [...new Set(clipQueueRef.current.map(clip => clip.url))];
    uniqueUrls.forEach(itemUrl => URL.revokeObjectURL(itemUrl));
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, []);

  function loadMusic(selected) {
    if (!selected || !selected.type.startsWith('audio/')) { setMessage('Selecciona un archivo de audio compatible.'); return; }
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    const nextUrl = URL.createObjectURL(selected);
    setMusicFile(selected); setMusicUrl(nextUrl);
    setMessage('Música de fondo cargada localmente. Se mezclará al exportar.');
    if (musicInputRef.current) musicInputRef.current.value = '';
  }

  function removeMusic() {
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    setMusicFile(null); setMusicUrl('');
    if (musicAudioRef.current) { musicAudioRef.current.pause(); musicAudioRef.current.removeAttribute('src'); }
    setMessage('Música de fondo retirada.');
  }

  function loadFiles(selectedFiles) {
    const validFiles = Array.from(selectedFiles || []).filter(item => item.type.startsWith('video/'));
    if (!validFiles.length) { setMessage('Selecciona uno o más archivos de video compatibles.'); return; }
    const added = validFiles.map(selected => ({ id: crypto.randomUUID(), file: selected, url: URL.createObjectURL(selected), duration: 0, segmentStart: 0, segmentEnd: null }));
    const nextQueue = [...clipQueueRef.current, ...added];
    clipQueueRef.current = nextQueue; setClipQueue(nextQueue);
    if (!selectedClipId) {
      const first = added[0];
      setSelectedClipId(first.id); setFile(first.file); setUrl(first.url);
      setDuration(0); setStart(0); setEnd(0); setCurrentTime(0); setSubtitles([]);
    }
    setMessage(`Se agregaron ${added.length} clip(s) a tu secuencia. Elige uno para editarlo.`);
    if (inputRef.current) inputRef.current.value = '';
  }

  function updateQueue(nextQueue) { clipQueueRef.current = nextQueue; setClipQueue(nextQueue); }

  function selectClip(clip) {
    if (!clip || clip.id === selectedClipId) return;
    setSelectedClipId(clip.id); setFile(clip.file); setUrl(clip.url);
    setDuration(clip.duration || 0); setStart(clip.segmentStart || 0); setEnd(clip.segmentEnd ?? clip.duration ?? 0); setCurrentTime(clip.segmentStart || 0);
    setSubtitles([]); setSubtitleStart(0); setSubtitleEnd(Math.min(3, clip.duration || 3));
    setMessage(`Editando: ${clip.file.name}. Los subtítulos se gestionan por clip.`);
  }

  function moveClip(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= clipQueue.length) return;
    const next = [...clipQueue]; [next[index], next[target]] = [next[target], next[index]];
    updateQueue(next);
  }

  function splitCurrentClip() {
    const clip = clipQueue.find(item => item.id === selectedClipId);
    const cutAt = videoRef.current?.currentTime ?? currentTime;
    if (!clip || cutAt <= start + 0.5 || cutAt >= end - 0.5) {
      setMessage('Coloca el cursor dentro del clip, dejando al menos medio segundo a cada lado.');
      return;
    }
    const first = { ...clip, id: crypto.randomUUID(), segmentStart: start, segmentEnd: cutAt };
    const second = { ...clip, id: crypto.randomUUID(), segmentStart: cutAt, segmentEnd: end };
    const index = clipQueue.findIndex(item => item.id === clip.id);
    const next = [...clipQueue]; next.splice(index, 1, first, second);
    updateQueue(next); setSelectedClipId(first.id); setStart(first.segmentStart); setEnd(first.segmentEnd);
    setMessage('Clip dividido en dos segmentos editables. Cada segmento se puede exportar por separado.');
  }

  function duplicateClip(clip) {
    const copy = { ...clip, id: crypto.randomUUID() };
    const index = clipQueue.findIndex(item => item.id === clip.id);
    const next = [...clipQueue]; next.splice(index + 1, 0, copy); updateQueue(next);
    setMessage('Clip duplicado en la secuencia.');
  }

  function removeClip(clip) {
    const next = clipQueue.filter(item => item.id !== clip.id);
    if (!next.some(item => item.url === clip.url)) URL.revokeObjectURL(clip.url);
    updateQueue(next);
    if (clip.id === selectedClipId) {
      const nextSelected = next[Math.min(clipQueue.findIndex(item => item.id === clip.id), next.length - 1)];
      if (nextSelected) {
        setSelectedClipId(nextSelected.id); setFile(nextSelected.file); setUrl(nextSelected.url);
        setDuration(nextSelected.duration || 0); setStart(nextSelected.segmentStart || 0); setEnd(nextSelected.segmentEnd ?? nextSelected.duration ?? 0); setCurrentTime(nextSelected.segmentStart || 0); setSubtitles([]);
      } else {
        setSelectedClipId(null); setFile(null); setUrl(''); setDuration(0); setStart(0); setEnd(0); setSubtitles([]);
      }
    }
    setMessage('Clip eliminado de la secuencia.');
  }

  function clearFile() {
    [...new Set(clipQueue.map(clip => clip.url))].forEach(itemUrl => URL.revokeObjectURL(itemUrl));
    updateQueue([]); setSelectedClipId(null);
    setFile(null); setUrl(''); setDuration(0); setStart(0); setEnd(0); setSubtitles([]);
    if (inputRef.current) inputRef.current.value = '';
    setMessage('Secuencia vacía. Agrega uno o varios videos.');
  }

  function onMetadata() {
    const d = videoRef.current?.duration || 0;
    const selectedClip = clipQueueRef.current.find(clip => clip.id === selectedClipId);
    setDuration(d); setStart(selectedClip?.segmentStart || 0); setEnd(selectedClip?.segmentEnd ?? d); setSubtitleEnd(Math.min(3, d));
    updateQueue(clipQueueRef.current.map(clip => clip.id === selectedClipId ? { ...clip, duration: d } : clip));
  }

  function addSubtitle() {
    const text = subtitleText.trim();
    if (!text || subtitleStart < 0 || subtitleEnd <= subtitleStart || (duration && subtitleEnd > duration)) {
      setMessage('Revisa el texto y los tiempos del subtítulo.');
      return;
    }
    setSubtitles(items => [...items, { id: crypto.randomUUID(), start: Number(subtitleStart), end: Number(subtitleEnd), text }].sort((a,b) => a.start - b.start));
    setSubtitleText('');
    setMessage('Subtítulo agregado. Se mostrará al reproducir el video.');
  }

  async function importSrt(selected) {
    if (!selected) return;
    try {
      const parsed = parseSrt(await selected.text());
      if (!parsed.length) throw new Error('No encontré subtítulos SRT válidos en ese archivo.');
      setSubtitles(parsed);
      setMessage(`Se importaron ${parsed.length} subtítulos desde el archivo SRT.`);
      setActiveTool('captions');
    } catch (error) { setMessage(error.message || 'No se pudo leer el archivo SRT.'); }
    if (srtRef.current) srtRef.current.value = '';
  }

  function downloadSrt() {
    if (!subtitles.length) return;
    const content = subtitles.map((item, index) => `${index + 1}\n${stamp(item.start)} --> ${stamp(item.end)}\n${item.text}`).join('\n\n') + '\n';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = downloadUrl; a.download = (file?.name.replace(/\.[^.]+$/, '') || 'oaxaca-ai') + '.srt';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(downloadUrl), 30000);
    setMessage('Archivo SRT descargado. Puedes usarlo junto al video.');
  }

  async function exportClip() {
    const video = videoRef.current;
    if (!video || !file || exporting) return;
    if (!Number.isFinite(end) || end <= start || start < 0 || end > duration) {
      setMessage('Revisa el inicio y final del recorte.'); return;
    }
    const capture = video.captureStream || video.mozCaptureStream;
    if (!capture || !window.MediaRecorder) {
      setMessage('Tu navegador no permite exportar desde esta función. Prueba Chrome actualizado.'); return;
    }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    if (!mime) { setMessage('Este navegador no ofrece un formato WebM compatible.'); return; }
    setExporting(true); setMessage('Exportando en tiempo real. Mantén esta pestaña abierta…'); chunksRef.current = [];
    try {
      video.pause();
      if (Math.abs(video.currentTime - start) > 0.05) {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('No se pudo posicionar el video.')), 10000);
          video.addEventListener('seeked', () => { clearTimeout(timer); resolve(); }, { once: true });
          video.currentTime = start;
        });
      }
      video.volume = volume;
      video.playbackRate = playbackSpeed;
      const sourceStream = capture.call(video);
      const canvas = document.createElement('canvas');
      const sourceWidth = video.videoWidth || 1280, sourceHeight = video.videoHeight || 720;
      const ratios = { '16:9': 16/9, '9:16': 9/16, '1:1': 1 };
      const ratio = aspectRatio === 'original' ? sourceWidth / sourceHeight : ratios[aspectRatio];
      const baseWidth = aspectRatio === 'original' ? sourceWidth : aspectRatio === '9:16' ? 720 : 1280;
      const baseHeight = aspectRatio === 'original' ? sourceHeight : Math.round(baseWidth / ratio);
      const scale = Math.min(1, 1280 / baseWidth, 1920 / baseHeight);
      canvas.width = Math.max(2, Math.round(baseWidth * scale));
      canvas.height = Math.max(2, Math.round(baseHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx || !canvas.captureStream) throw new Error('Tu navegador no permite crear el video con textos incrustados.');
      const stream = canvas.captureStream(30);
      if (!muted) sourceStream.getAudioTracks().forEach(track => stream.addTrack(track));
      let musicStream = null;
      if (musicUrl && musicAudioRef.current) {
        const music = musicAudioRef.current;
        music.src = musicUrl; music.currentTime = 0; music.volume = musicVolume; music.loop = true;
        const musicCapture = music.captureStream || music.mozCaptureStream;
        if (musicCapture) { musicStream = musicCapture.call(music); musicStream.getAudioTracks().forEach(track => stream.addTrack(track)); }
      }
      const recorder = new MediaRecorder(stream, { mimeType }); recorderRef.current = recorder;
      const drawFrame = () => {
        ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        const fit = Math.min(canvas.width / sourceWidth, canvas.height / sourceHeight);
        const drawWidth = sourceWidth * fit, drawHeight = sourceHeight * fit;
        ctx.save();
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
        ctx.translate(canvas.width / 2, canvas.height / 2);
        const angle = rotation * Math.PI / 180;
        ctx.rotate(angle);
        ctx.scale(mirror ? -1 : 1, 1);
        const rotatedWidth = rotation % 180 ? drawHeight : drawWidth;
        const rotatedHeight = rotation % 180 ? drawWidth : drawHeight;
        ctx.drawImage(video, -rotatedWidth / 2, -rotatedHeight / 2, rotatedWidth, rotatedHeight);
        ctx.restore();
        if (textMaskEnabled) {
          const mx = Math.round(canvas.width * maskX / 100), my = Math.round(canvas.height * maskY / 100);
          const mw = Math.max(1, Math.min(canvas.width - mx, Math.round(canvas.width * maskWidth / 100)));
          const mh = Math.max(1, Math.min(canvas.height - my, Math.round(canvas.height * maskHeight / 100)));
          const patch = document.createElement('canvas'); patch.width = mw; patch.height = mh;
          const patchCtx = patch.getContext('2d');
          if (patchCtx) { patchCtx.filter = `blur(${maskBlur}px)`; patchCtx.drawImage(canvas, mx, my, mw, mh, -maskBlur, -maskBlur, mw + maskBlur * 2, mh + maskBlur * 2); ctx.save(); ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip(); ctx.drawImage(patch, mx, my, mw, mh); ctx.restore(); }
        }
        const elapsed = video.currentTime - start;
        const remaining = end - video.currentTime;
        const fadeAlpha = Math.min(fadeIn > 0 ? Math.max(0, elapsed / fadeIn) : 1, fadeOut > 0 ? Math.max(0, remaining / fadeOut) : 1);
        if (fadeAlpha < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fadeAlpha})`; ctx.fillRect(0,0,canvas.width,canvas.height); }
        const activeCaption = subtitles.find(item => video.currentTime >= item.start && video.currentTime <= item.end);
        const drawLabel = (label, y, fontSize, background) => {
          if (!label) return;
          const maxWidth = canvas.width * .88, words = label.split(/\s+/), lines = [];
          let line = '';
          ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
          words.forEach(word => { const test = line ? line + ' ' + word : word; if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test; });
          if (line) lines.push(line);
          const lineHeight = fontSize * 1.3, blockHeight = lines.length * lineHeight + 22;
          ctx.fillStyle = background; ctx.fillRect(canvas.width * .04, y - fontSize - 10, canvas.width * .92, blockHeight);
          ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          lines.forEach((part, index) => ctx.fillText(part, canvas.width / 2, y + index * lineHeight));
        };
        if (overlayText.trim()) {
          const y = overlayPosition === 'top' ? 35 + Math.max(18, canvas.width * .035) : overlayPosition === 'center' ? canvas.height / 2 : canvas.height - (activeCaption ? 100 : 45);
          drawLabel(overlayText.trim(), y, Math.max(18, canvas.width * .035), 'rgba(10,10,16,.68)');
        }
        if (activeCaption) drawLabel(activeCaption.text, canvas.height - 34, Math.max(16, canvas.width * .028), 'rgba(0,0,0,.78)');
        if (recorder.state === 'recording' && video.currentTime < end) frameRef.current = requestAnimationFrame(drawFrame);
      };
      recorder.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
      recorder.onerror = () => { cancelAnimationFrame(frameRef.current); setMessage('Ocurrió un error durante la exportación.'); setExporting(false); };
      recorder.onstop = () => {
        cancelAnimationFrame(frameRef.current);
        const blob = new Blob(chunksRef.current, { type: mime });
        if (!blob.size) { setMessage('La exportación quedó vacía. Inténtalo otra vez.'); setExporting(false); return; }
        if (downloadReadyUrl) URL.revokeObjectURL(downloadReadyUrl);
        const downloadUrl = URL.createObjectURL(blob);
        const downloadName = (file.name.replace(/\.[^.]+$/, '') || 'oaxaca-ai') + '-editado.webm';
        setDownloadReadyUrl(downloadUrl); setDownloadReadyName(downloadName);
        stream.getTracks().forEach(track => track.stop()); sourceStream.getTracks().forEach(track => track.stop());
        if (musicAudioRef.current) musicAudioRef.current.pause();
        setExporting(false); setPlaying(false); video.playbackRate = playbackSpeed;
        setMessage('¡Exportación terminada! Se aplicaron el texto, subtítulos y formato de lienzo seleccionados.');
      };
      recorder.start(250); frameRef.current = requestAnimationFrame(drawFrame);
      if (musicUrl && musicAudioRef.current) await musicAudioRef.current.play();
      video.ontimeupdate = () => {
        if (video.currentTime >= end) { video.pause(); video.ontimeupdate = null; if (recorder.state === 'recording') recorder.stop(); }
      };
      await video.play(); setPlaying(true);
    } catch (error) { if (musicAudioRef.current) musicAudioRef.current.pause(); setExporting(false); setPlaying(false); setMessage(error?.message || 'No se pudo exportar este video.'); }
  }

  async function exportSequence() {
    if (clipQueue.length < 2 || exporting) return;
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
      setMessage('Tu navegador no admite exportar una secuencia combinada. Prueba Chrome actualizado.');
      return;
    }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(type => MediaRecorder.isTypeSupported(type));
    if (!mime) { setMessage('No hay un formato WebM compatible en este navegador.'); return; }
    setExporting(true); setMessage('Uniendo clips en tiempo real. Mantén esta pestaña abierta…');
    const canvas = document.createElement('canvas'); canvas.width = 1280; canvas.height = 720;
    const ctx = canvas.getContext('2d');
    const video = document.createElement('video'); video.playsInline = true; video.preload = 'auto';
    video.volume = volume; video.playbackRate = playbackSpeed;
    let sourceStream = null; let outputStream = null; let recorder = null; let raf = 0;
    const chunks = [];
    const waitEvent = (target, eventName) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Tiempo agotado al cargar uno de los clips.')), 15000);
      target.addEventListener(eventName, () => { clearTimeout(timer); resolve(); }, { once: true });
      target.addEventListener('error', () => { clearTimeout(timer); reject(new Error('No se pudo leer uno de los videos.')); }, { once: true });
    });
    try {
      const first = clipQueue[0];
      video.src = first.url; video.load();
      await waitEvent(video, 'loadedmetadata');
      sourceStream = video.captureStream ? video.captureStream() : video.mozCaptureStream?.();
      if (!sourceStream) throw new Error('Este navegador no permite capturar el audio de los clips.');
      outputStream = canvas.captureStream(30);
      if (!muted) sourceStream.getAudioTracks().forEach(track => outputStream.addTrack(track));
      let musicStream = null;
      if (musicUrl && musicAudioRef.current) {
        const music = musicAudioRef.current; music.src = musicUrl; music.currentTime = 0; music.volume = musicVolume; music.loop = true;
        const musicCapture = music.captureStream || music.mozCaptureStream;
        if (musicCapture) { musicStream = musicCapture.call(music); musicStream.getAudioTracks().forEach(track => outputStream.addTrack(track)); }
      }
      recorder = new MediaRecorder(outputStream, { mimeType }); recorderRef.current = recorder;
      recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
      const finished = new Promise((resolve, reject) => {
        recorder.onerror = () => reject(new Error('Falló la grabación de la secuencia.'));
        recorder.onstop = resolve;
      });
      const draw = () => {
        if (video.readyState >= 2 && video.videoWidth) {
          ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          const scale = Math.min(canvas.width / video.videoWidth, canvas.height / video.videoHeight);
          const w = video.videoWidth * scale, h = video.videoHeight * scale;
          ctx.drawImage(video, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
          if (textMaskEnabled) {
            const mx = Math.round(canvas.width * maskX / 100), my = Math.round(canvas.height * maskY / 100);
            const mw = Math.max(1, Math.min(canvas.width - mx, Math.round(canvas.width * maskWidth / 100)));
            const mh = Math.max(1, Math.min(canvas.height - my, Math.round(canvas.height * maskHeight / 100)));
            const patch = document.createElement('canvas'); patch.width = mw; patch.height = mh;
            const patchCtx = patch.getContext('2d');
            if (patchCtx) { patchCtx.filter = `blur(${maskBlur}px)`; patchCtx.drawImage(canvas, mx, my, mw, mh, -maskBlur, -maskBlur, mw + maskBlur * 2, mh + maskBlur * 2); ctx.save(); ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip(); ctx.drawImage(patch, mx, my, mw, mh); ctx.restore(); }
          }
        }
        if (recorder?.state === 'recording') raf = requestAnimationFrame(draw);
      };
      recorder.start(250); raf = requestAnimationFrame(draw);
      if (musicUrl && musicAudioRef.current) await musicAudioRef.current.play();
      for (let index = 0; index < clipQueue.length; index++) {
        const clip = clipQueue[index];
        if (index > 0) {
          const loaded = waitEvent(video, 'loadedmetadata');
          video.src = clip.url; video.load(); await loaded;
        }
        const clipStart = Math.max(0, Number(clip.segmentStart) || 0);
        const clipEnd = Math.min(video.duration, Number(clip.segmentEnd ?? clip.duration ?? video.duration));
        if (!(clipEnd > clipStart)) continue;
        if (Math.abs(video.currentTime - clipStart) > 0.05) {
          const seeking = waitEvent(video, 'seeked');
          video.currentTime = clipStart;
          await seeking;
        }
        await video.play();
        await new Promise((resolve, reject) => {
          const onTime = () => {
            if (video.currentTime >= clipEnd) { video.pause(); video.removeEventListener('timeupdate', onTime); resolve(); }
          };
          video.addEventListener('timeupdate', onTime);
          video.addEventListener('error', () => { video.removeEventListener('timeupdate', onTime); reject(new Error('Error reproduciendo un clip de la secuencia.')); }, { once: true });
        });
      }
      video.pause();
      if (recorder.state === 'recording') recorder.stop();
      await finished;
      const blob = new Blob(chunks, { type: mime });
      if (!blob.size) throw new Error('La secuencia quedó vacía. Inténtalo otra vez.');
      if (downloadReadyUrl) URL.revokeObjectURL(downloadReadyUrl);
      const downloadUrl = URL.createObjectURL(blob);
      setDownloadReadyUrl(downloadUrl); setDownloadReadyName('oaxaca-ai-secuencia.webm');
      setMessage('¡Secuencia lista! Pulsa «Descargar video editado» debajo de la vista previa.');
    } catch (error) {
      if (recorder?.state === 'recording') recorder.stop();
      setMessage(error?.message || 'No se pudo unir la secuencia.');
    } finally {
      cancelAnimationFrame(raf);
      outputStream?.getTracks().forEach(track => track.stop());
      if (musicAudioRef.current) musicAudioRef.current.pause();
      sourceStream?.getTracks().forEach(track => track.stop());
      video.pause(); video.removeAttribute('src'); video.load();
      setExporting(false); setPlaying(false);
    }
  }

  function saveProjectSettings() {
    const data = { app: 'OAXACA AI', version: '0.8.0', settings: { start, end, volume, playbackSpeed, aspectRatio, muted, mirror, rotation, brightness, contrast, saturation, fadeIn, fadeOut, overlayText, overlayPosition, musicVolume }, subtitles };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const link = document.createElement('a'); const objectUrl = URL.createObjectURL(blob); link.href = objectUrl; link.download = 'oaxaca-ai-proyecto.json'; link.click(); URL.revokeObjectURL(objectUrl);
    setMessage('Configuración del proyecto guardada en JSON. Los videos originales permanecen en tu dispositivo.');
  }

  async function loadProjectSettings(selected) {
    if (!selected) return;
    try {
      const data = JSON.parse(await selected.text());
      if (data.app !== 'OAXACA AI' || !data.settings) throw new Error('Este archivo no es un proyecto válido de OAXACA AI.');
      const v = data.settings;
      setStart(Number(v.start) || 0); setEnd(Number(v.end) || duration);
      setVolume(Number(v.volume ?? 1)); setPlaybackSpeed(Number(v.playbackSpeed ?? 1)); setAspectRatio(v.aspectRatio || 'original');
      setMuted(Boolean(v.muted)); setMirror(Boolean(v.mirror)); setRotation(Number(v.rotation) || 0);
      setBrightness(Number(v.brightness ?? 100)); setContrast(Number(v.contrast ?? 100)); setSaturation(Number(v.saturation ?? 100));
      setFadeIn(Number(v.fadeIn) || 0); setFadeOut(Number(v.fadeOut) || 0); setMusicVolume(Number(v.musicVolume ?? 0.35)); setOverlayText(v.overlayText || ''); setOverlayPosition(v.overlayPosition || 'top');
      setSubtitles(Array.isArray(data.subtitles) ? data.subtitles : []);
      setMessage('Configuración cargada. Vuelve a importar los videos originales para continuar.');
    } catch (error) { setMessage(error.message || 'No se pudo cargar el proyecto.'); }
    if (projectRef.current) projectRef.current.value = '';
  }

  function saveSnapshot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) { setMessage('Primero carga un video y espera a que aparezca la vista previa.'); return; }
    const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    if (mirror) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => { if (!blob) return; const link = document.createElement('a'); const objectUrl = URL.createObjectURL(blob); link.href = objectUrl; link.download = 'oaxaca-ai-fotograma.png'; link.click(); URL.revokeObjectURL(objectUrl); setMessage('Fotograma PNG guardado.'); }, 'image/png');
  }

  const active = tools.find(tool => tool.id === activeTool);
  const visibleSubtitle = subtitles.find(item => currentTime >= item.start && currentTime <= item.end);
  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark"><Aperture size={22}/></span><span>OAXACA <b>AI</b><small>VIDEO STUDIO</small></span></a>
      <div className="side-label">ESPACIO DE TRABAJO</div>
      <button className="side-link selected"><Clapperboard size={18}/> Editor</button>
      <button className="side-link" disabled title="Biblioteca: próximamente"><FolderOpen size={18}/> Biblioteca · próximamente</button>
      <div className="side-bottom"><div className="privacy-card"><span className="privacy-dot"/> MODO LOCAL<small>Sin subir tus videos</small></div><div className="version">OAXACA AI · v0.8.1</div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div><div className="eyebrow">TU CREATIVIDAD, SIN SUSCRIPCIONES</div><h1>Estudio de video</h1></div><div className="top-actions"><span className="free-pill">100% SIN COSTO</span><button className="icon-button" title="Ir a proyecto y guardar ajustes" onClick={() => document.querySelector('.project-tools')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}><Layers3 size={18}/></button></div></header>
      <div className="workspace">
        <section className="preview-column">
          <div className="section-heading"><div><span className="eyebrow">LIENZO</span><h2>Vista previa</h2></div><div className="clip-header-actions"><button className="text-button" onClick={() => inputRef.current?.click()}><Plus size={15}/> Añadir</button>{file && <button className="text-button" onClick={clearFile}><X size={15}/> Vaciar secuencia</button>}</div></div>
          <div className="preview-stage">{url ? <div className="video-wrap"><video ref={videoRef} src={url} controls playsInline className="video-preview" onLoadedMetadata={onMetadata} onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}/>{textMaskEnabled && <div className="text-mask-preview" style={{left:`${maskX}%`,top:`${maskY}%`,width:`${maskWidth}%`,height:`${maskHeight}%`,backdropFilter:`blur(${Math.max(2,maskBlur/2)}px)`,WebkitBackdropFilter:`blur(${Math.max(2,maskBlur/2)}px)`}}><span>Zona cubierta</span></div>}{overlayText.trim() && <div className={`overlay-preview overlay-${overlayPosition}`}>{overlayText}</div>}{visibleSubtitle && <div className="subtitle-preview">{visibleSubtitle.text}</div>}</div> : <div className="empty-state"><div className="upload-icon"><Film size={30}/></div><h3>Tu próximo video empieza aquí</h3><p>Importa un video desde tu dispositivo para editarlo sin subirlo a internet.</p><button className="primary-button" onClick={() => inputRef.current?.click()}><Upload size={17}/> Importar videos</button><span className="format-hint">Formatos compatibles con tu navegador</span></div>}</div>
          <div className="status-line"><span className="status-dot"/>{message}</div>
          {downloadReadyUrl && <div className="download-ready"><a className="primary-button export-button" href={downloadReadyUrl} download={downloadReadyName}><Download size={17}/> Descargar video editado</a><p>Si no comienza, mantén pulsado el enlace y elige «Descargar enlace».</p></div>}
          <input ref={inputRef} type="file" accept="video/*" multiple hidden onChange={e => loadFiles(e.target.files)}/>
          <input ref={srtRef} type="file" accept=".srt,text/plain" hidden onChange={e => importSrt(e.target.files?.[0])}/>
          <div className="timeline-card clip-queue-card">
            <div className="timeline-title"><div><Layers3 size={16}/><b>Secuencia de clips</b></div><span>{clipQueue.length} clips</span></div>
            <p className="editor-hint">Importa varios videos, selecciona cuál editar y organiza el orden de tu proyecto.</p>
            <div className="queue-toolbar"><button className="secondary-button queue-add" onClick={() => inputRef.current?.click()}><Plus size={15}/> Añadir videos</button><button className="secondary-button queue-add" disabled={!file || end - start < 1 || currentTime <= start + .5 || currentTime >= end - .5} onClick={splitCurrentClip}><Scissors size={15}/> Dividir en el cursor</button><button className="primary-button queue-add" disabled={clipQueue.length < 2 || exporting} onClick={exportSequence}><Download size={15}/> {exporting ? "Exportando…" : "Unir y exportar"}</button></div>
            {clipQueue.length > 0 ? <div className="clip-queue-list">{clipQueue.map((clip,index) => <div key={clip.id} className={clip.id === selectedClipId ? 'queue-item selected' : 'queue-item'}>
              <button className="queue-select" onClick={() => selectClip(clip)}><span className="queue-index">{index + 1}</span><span className="queue-name">{clip.file.name}</span><small>{clip.segmentEnd !== null && clip.segmentEnd !== undefined ? `${fmt(clip.segmentStart || 0)}–${fmt(clip.segmentEnd)}` : clip.duration ? fmt(clip.duration) : 'Cargando…'}</small></button>
              <div className="queue-actions"><button title="Subir" disabled={index === 0} onClick={() => moveClip(index,-1)}><ChevronUp size={14}/></button><button title="Bajar" disabled={index === clipQueue.length - 1} onClick={() => moveClip(index,1)}><ChevronDown size={14}/></button><button title="Duplicar" onClick={() => duplicateClip(clip)}><Copy size={14}/></button><button title="Eliminar" onClick={() => removeClip(clip)}><Trash2 size={14}/></button></div>
            </div>)}</div> : <div className="track-empty">Aún no hay clips. Puedes agregar varios de una vez.</div>}
            <p className="queue-note">Puedes organizar y editar cada clip por separado. Usa «Unir y exportar» para crear un único WebM en el orden de la lista. La unión se procesa en tiempo real.</p>
          </div>
          <div className="timeline-card">
            <div className="timeline-title"><div><Scissors size={16}/><b>Recortar video</b></div><span>{file ? fmt(duration) + ' min:seg' : 'Sin clips'}</span></div>
            {file ? <div className="trim-controls">
              <label>INICIO <input type="number" min="0" max={Math.max(0,duration)} step="0.1" value={start} onChange={e => setStart(Math.max(0,Math.min(Number(e.target.value),duration)))}/> <small>seg</small></label>
              <label>FINAL <input type="number" min="0" max={duration} step="0.1" value={end} onChange={e => setEnd(Math.max(0,Math.min(Number(e.target.value),duration)))}/> <small>seg</small></label>
              <button className="secondary-button export-button" disabled={exporting || end <= start} onClick={exportClip}>{exporting ? <><Pause size={15}/> Exportando…</> : <><Download size={15}/> Exportar recorte</>}</button>
              <p>Duración del recorte: {Math.max(0,end-start).toFixed(1)} segundos. Exportación WebM en tiempo real.</p>
            </div> : <div className="track-empty">Importa un video para activar el recorte.</div>}
          </div>
          <div className="timeline-card media-controls">
            <div className="timeline-title"><div><AudioLines size={16}/><b>Audio y reproducción</b></div><span>Controles locales</span></div>
            <div className="media-control-grid">
              <label>VOLUMEN · {Math.round(volume * 100)}%<input type="range" min="0" max="1" step="0.05" value={volume} onChange={e => { const value = Number(e.target.value); setVolume(value); if (videoRef.current) videoRef.current.volume = value; }}/></label>
              <label>VELOCIDAD<select value={playbackSpeed} onChange={e => { const value = Number(e.target.value); setPlaybackSpeed(value); if (videoRef.current) videoRef.current.playbackRate = value; }}><option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1">1× normal</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select></label>
              <label>FORMATO DEL LIENZO<select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)}><option value="original">Original</option><option value="16:9">Horizontal 16:9</option><option value="9:16">Vertical 9:16</option><option value="1:1">Cuadrado 1:1</option></select></label>
              <label><span>BRILLO · {brightness}%</span><input type="range" min="50" max="150" value={brightness} onChange={e => setBrightness(Number(e.target.value))}/></label>
              <label><span>CONTRASTE · {contrast}%</span><input type="range" min="50" max="150" value={contrast} onChange={e => setContrast(Number(e.target.value))}/></label>
              <label><span>SATURACIÓN · {saturation}%</span><input type="range" min="0" max="200" value={saturation} onChange={e => setSaturation(Number(e.target.value))}/></label>
              <label>ROTACIÓN<select value={rotation} onChange={e => setRotation(Number(e.target.value))}><option value="0">0°</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>
              <label>FUNDIDO DE ENTRADA<select value={fadeIn} onChange={e => setFadeIn(Number(e.target.value))}><option value="0">Desactivado</option><option value="0.5">0.5 s</option><option value="1">1 s</option><option value="2">2 s</option><option value="3">3 s</option></select></label>
              <label>FUNDIDO DE SALIDA<select value={fadeOut} onChange={e => setFadeOut(Number(e.target.value))}><option value="0">Desactivado</option><option value="0.5">0.5 s</option><option value="1">1 s</option><option value="2">2 s</option><option value="3">3 s</option></select></label>
              <label className="toggle-label"><input type="checkbox" checked={muted} onChange={e => setMuted(e.target.checked)}/> Silenciar audio original</label>
              <label className="toggle-label"><input type="checkbox" checked={mirror} onChange={e => setMirror(e.target.checked)}/> Voltear horizontalmente</label>
            </div>
            <p className="editor-hint">El volumen y la velocidad también se aplican al exportar. Los formatos distintos al original agregan bandas negras sin cortar el contenido.</p>
          </div>
          <div className="timeline-card text-removal-tools">
            <div className="timeline-title"><div><WandSparkles size={16}/><b>Quitar letras del video</b></div><span>Herramienta principal</span></div>
            <p className="editor-hint">Activa la zona y colócala encima de las letras o marca de agua. Se aplica al exportar el clip. Es desenfoque localizado, no reconstrucción IA del fondo.</p>
            <label className="toggle-label"><input type="checkbox" checked={textMaskEnabled} onChange={e => setTextMaskEnabled(e.target.checked)}/> Activar borrado visual de letras</label>
            {textMaskEnabled && <div className="mask-controls">
              <label>POSICIÓN HORIZONTAL · {maskX}%<input type="range" min="0" max="95" value={maskX} onChange={e=>setMaskX(Number(e.target.value))}/></label>
              <label>POSICIÓN VERTICAL · {maskY}%<input type="range" min="0" max="95" value={maskY} onChange={e=>setMaskY(Number(e.target.value))}/></label>
              <label>ANCHO DE ZONA · {maskWidth}%<input type="range" min="5" max="100" value={maskWidth} onChange={e=>setMaskWidth(Number(e.target.value))}/></label>
              <label>ALTO DE ZONA · {maskHeight}%<input type="range" min="3" max="60" value={maskHeight} onChange={e=>setMaskHeight(Number(e.target.value))}/></label>
              <label>INTENSIDAD · {maskBlur}px<input type="range" min="2" max="30" value={maskBlur} onChange={e=>setMaskBlur(Number(e.target.value))}/></label>
            </div>}
          </div>
          <div className="timeline-card music-tools">
            <div className="timeline-title"><div><AudioLines size={16}/><b>Música de fondo</b></div><span>Audio local</span></div>
            <div className="subtitle-actions"><button className="secondary-button" onClick={() => musicInputRef.current?.click()}><Plus size={15}/> Elegir música</button>{musicFile && <button className="secondary-button" onClick={removeMusic}><Trash2 size={15}/> Quitar música</button>}</div>
            <input ref={musicInputRef} type="file" accept="audio/*" hidden onChange={e => loadMusic(e.target.files?.[0])}/>
            <audio ref={musicAudioRef} preload="auto" />
            {musicFile ? <><p className="editor-hint">{musicFile.name}</p><label className="music-volume">VOLUMEN DE MÚSICA · {Math.round(musicVolume * 100)}%<input type="range" min="0" max="1" step="0.05" value={musicVolume} onChange={e => setMusicVolume(Number(e.target.value))}/></label></> : <p className="editor-hint">Añade una pista de audio del dispositivo. Se repetirá si el video dura más que la música. La mezcla depende de la compatibilidad del navegador.</p>}
          </div>
          <div className="timeline-card project-tools">
            <div className="timeline-title"><div><Layers3 size={16}/><b>Proyecto y fotogramas</b></div><span>Archivos locales</span></div>
            <div className="subtitle-actions"><button className="secondary-button" onClick={saveProjectSettings}><Download size={15}/> Guardar ajustes</button><button className="secondary-button" onClick={() => projectRef.current?.click()}><FolderOpen size={15}/> Cargar ajustes</button><button className="secondary-button" onClick={saveSnapshot}><ImagePlus size={15}/> Guardar fotograma PNG</button></div>
            <input ref={projectRef} type="file" accept="application/json,.json" hidden onChange={e => loadProjectSettings(e.target.files?.[0])}/>
            <p className="editor-hint">El archivo JSON guarda ajustes y subtítulos, no contiene los videos. Para reabrir el proyecto, conserva e importa tus videos originales.</p>
          </div>
          <div className="timeline-card subtitle-editor">
            <div className="timeline-title"><div><Captions size={16}/><b>Editor de subtítulos</b></div><span>{subtitles.length} pistas</span></div>
            <p className="editor-hint">Agrega texto con tiempos o importa un archivo .srt. La vista previa se sincroniza con el video.</p>
            <textarea value={subtitleText} onChange={e => setSubtitleText(e.target.value)} placeholder="Escribe aquí el subtítulo…" rows="2"/>
            <div className="subtitle-times">
              <label>DESDE (seg)<input type="number" min="0" step="0.1" value={subtitleStart} onChange={e => setSubtitleStart(Number(e.target.value))}/></label>
              <label>HASTA (seg)<input type="number" min="0" step="0.1" value={subtitleEnd} onChange={e => setSubtitleEnd(Number(e.target.value))}/></label>
            </div>
            <div className="subtitle-actions"><button className="secondary-button" onClick={addSubtitle}><Plus size={15}/> Agregar subtítulo</button><button className="secondary-button" onClick={() => srtRef.current?.click()}><FileText size={15}/> Importar SRT</button><button className="secondary-button" disabled={!subtitles.length} onClick={downloadSrt}><Download size={15}/> Descargar SRT</button></div>
            {subtitles.length > 0 && <div className="subtitle-list">{subtitles.map((item,index) => <div className="subtitle-row" key={item.id}><span>{fmt(item.start)}–{fmt(item.end)}</span><p>{item.text}</p><button title="Eliminar subtítulo" onClick={() => setSubtitles(items => items.filter(entry => entry.id !== item.id))}><Trash2 size={15}/></button></div>)}</div>}
            <div className="overlay-editor">
              <div className="timeline-title"><div><Layers3 size={16}/><b>Texto sobre el video</b></div><span>Se incrusta al exportar</span></div>
              <input className="overlay-input" value={overlayText} onChange={e => setOverlayText(e.target.value)} placeholder="Escribe un título o marca de agua…"/>
              <div className="overlay-position"><label>POSICIÓN</label><select value={overlayPosition} onChange={e => setOverlayPosition(e.target.value)}><option value="top">Arriba</option><option value="center">Centro</option><option value="bottom">Abajo</option></select></div>
              <p className="editor-hint">El texto y los subtítulos se dibujan en el archivo WebM exportado. El audio original se conserva cuando el navegador lo permite.</p>
            </div>
          </div>
        </section>
        <aside className="tools-column">
          <div className="section-heading"><div><span className="eyebrow">CAJA DE HERRAMIENTAS</span><h2>Herramientas IA</h2></div><Sparkles size={19} className="sparkle"/></div>
          <div className="tool-grid">{tools.map(({id,label,icon:Icon}) => <button key={id} className={activeTool===id?'tool-card active':'tool-card'} disabled={['audio','translate','enhance'].includes(id)} onClick={() => setActiveTool(id)} title={['audio','translate','enhance'].includes(id) ? 'Esta función todavía no está disponible' : label}><span className="tool-icon"><Icon size={19}/></span><span>{label}{['audio','translate','enhance'].includes(id) ? ' · Próximamente' : ''}</span></button>)}</div>
          <div className="tool-detail"><div className="detail-icon"><active.icon size={20}/></div><span className="eyebrow">HERRAMIENTA SELECCIONADA</span><h3>{active.label}</h3><p>{active.note}</p>{activeTool === 'cut' ? <button className="secondary-button" onClick={() => document.querySelector('.trim-controls')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Ir a controles de recorte</button> : activeTool === 'captions' ? <button className="secondary-button" onClick={() => document.querySelector('.subtitle-editor')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Abrir editor de subtítulos</button> : activeTool === 'remove' ? <button className="secondary-button" onClick={() => document.querySelector('.text-removal-tools')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}>Abrir quitar letras</button> : <p className="editor-hint">Esta herramienta todavía no está implementada.</p>}</div>
          <div className="coming-card"><ImagePlus size={18}/><div><b>Generación de video</b><span>En investigación · modelos abiertos</span></div></div>
          <div className="coming-card"><AudioLines size={18}/><div><b>Audio y subtítulos IA</b><span>Subtítulos + texto incrustados en exportación</span></div></div>
        </aside>
      </div>
      <footer className="footer"><span>OAXACA AI · Hecho para crear, no para cobrar.</span><span>Procesamiento local primero <i>●</i></span></footer>
    </section>
  </main>;
}
