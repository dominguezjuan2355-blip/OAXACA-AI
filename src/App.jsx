import { useEffect, useRef, useState } from 'react';
import { Aperture, AudioLines, Captions, Clapperboard, Download, Film, FolderOpen, Gauge, ImagePlus, Languages, Layers3, Scissors, Sparkles, Upload, WandSparkles, X, Play, Pause } from 'lucide-react';

const tools = [
  { id: 'cut', label: 'Cortar video', icon: Scissors, note: 'Recorta un fragmento y expórtalo como WebM.' },
  { id: 'captions', label: 'Subtítulos', icon: Captions, note: 'Generación local de subtítulos: próximamente.' },
  { id: 'audio', label: 'Mejorar audio', icon: AudioLines, note: 'Procesamiento de audio: próximamente.' },
  { id: 'remove', label: 'Quitar objetos', icon: WandSparkles, note: 'Requiere modelos compatibles y hardware suficiente.' },
  { id: 'translate', label: 'Traducir', icon: Languages, note: 'Traducción local: próximamente.' },
  { id: 'enhance', label: 'Mejorar calidad', icon: Gauge, note: 'Mejora de video: próximamente.' }
];

const fmt = (n) => Number.isFinite(n) ? new Date(n * 1000).toISOString().slice(14, 19) : '00:00';

export default function App() {
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState('');
  const [activeTool, setActiveTool] = useState('cut');
  const [message, setMessage] = useState('Tus archivos se procesan localmente en esta primera versión.');
  const [duration, setDuration] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [playing, setPlaying] = useState(false);
  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }, [url]);

  function loadFile(selected) {
    if (!selected) return;
    if (!selected.type.startsWith('video/')) {
      setMessage('Selecciona un archivo de video compatible.');
      return;
    }
    if (url) URL.revokeObjectURL(url);
    const nextUrl = URL.createObjectURL(selected);
    setFile(selected);
    setUrl(nextUrl);
    setDuration(0);
    setStart(0);
    setEnd(0);
    setMessage('Video cargado localmente. No se ha enviado a ningún servidor.');
  }

  function clearFile() {
    if (url) URL.revokeObjectURL(url);
    setFile(null); setUrl(''); setDuration(0); setStart(0); setEnd(0);
    if (inputRef.current) inputRef.current.value = '';
    setMessage('Agrega un video para comenzar.');
  }

  function onMetadata() {
    const d = videoRef.current?.duration || 0;
    setDuration(d); setEnd(d);
  }

  async function exportClip() {
    const video = videoRef.current;
    if (!video || !file || exporting) return;
    if (!Number.isFinite(end) || end <= start || start < 0 || end > duration) {
      setMessage('Revisa el inicio y final del recorte.');
      return;
    }
    const capture = video.captureStream || video.mozCaptureStream;
    if (!capture || !window.MediaRecorder) {
      setMessage('Tu navegador no permite exportar desde esta función. Prueba Chrome actualizado.');
      return;
    }
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    if (!mime) { setMessage('Este navegador no ofrece un formato WebM compatible.'); return; }
    setExporting(true); setMessage('Exportando en tiempo real. Mantén esta pestaña abierta…');
    chunksRef.current = [];
    try {
      video.pause();
      if (Math.abs(video.currentTime - start) > 0.05) {
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('No se pudo posicionar el video.')), 10000);
          video.addEventListener('seeked', () => { clearTimeout(timer); resolve(); }, { once: true });
          video.currentTime = start;
        });
      }
      const stream = capture.call(video);
      const recorder = new MediaRecorder(stream, { mimeType: mime });
      recorderRef.current = recorder;
      recorder.ondataavailable = e => { if (e.data.size) chunksRef.current.push(e.data); };
      recorder.onerror = () => { setMessage('Ocurrió un error durante la exportación.'); setExporting(false); };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mime });
        const downloadUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl; a.download = (file.name.replace(/\.[^.]+$/, '') || 'oaxaca-ai') + '-recorte.webm';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 30000);
        stream.getTracks().forEach(track => track.stop());
        setExporting(false); setPlaying(false);
        setMessage('¡Exportación terminada! Se descargó tu recorte en formato WebM.');
      };
      video.ontimeupdate = () => {
        if (video.currentTime >= end) {
          video.pause();
          video.ontimeupdate = null;
          if (recorder.state === 'recording') recorder.stop();
        }
      };
      recorder.start(250);
      await video.play();
      setPlaying(true);
    } catch (error) {
      setExporting(false); setPlaying(false);
      setMessage(error?.message || 'No se pudo exportar este video.');
    }
  }

  const active = tools.find(tool => tool.id === activeTool);
  return <main className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark"><Aperture size={22}/></span><span>OAXACA <b>AI</b><small>VIDEO STUDIO</small></span></a>
      <div className="side-label">ESPACIO DE TRABAJO</div>
      <button className="side-link selected"><Clapperboard size={18}/> Editor</button>
      <button className="side-link" onClick={() => setMessage('La biblioteca estará disponible en una siguiente versión.')}><FolderOpen size={18}/> Biblioteca</button>
      <div className="side-bottom"><div className="privacy-card"><span className="privacy-dot"/> MODO LOCAL<small>Sin subir tus videos</small></div><div className="version">OAXACA AI · v0.2.0</div></div>
    </aside>
    <section className="main-area">
      <header className="topbar"><div><div className="eyebrow">TU CREATIVIDAD, SIN SUSCRIPCIONES</div><h1>Estudio de video</h1></div><div className="top-actions"><span className="free-pill">100% SIN COSTO</span><button className="icon-button" title="Proyecto"><Layers3 size={18}/></button></div></header>
      <div className="workspace">
        <section className="preview-column">
          <div className="section-heading"><div><span className="eyebrow">LIENZO</span><h2>Vista previa</h2></div>{file && <button className="text-button" onClick={clearFile}><X size={15}/> Quitar video</button>}</div>
          <div className="preview-stage">{url ? <video ref={videoRef} src={url} controls playsInline className="video-preview" onLoadedMetadata={onMetadata} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}/> : <div className="empty-state"><div className="upload-icon"><Film size={30}/></div><h3>Tu próximo video empieza aquí</h3><p>Importa un video desde tu dispositivo para editarlo sin subirlo a internet.</p><button className="primary-button" onClick={() => inputRef.current?.click()}><Upload size={17}/> Importar video</button><span className="format-hint">Formatos compatibles con tu navegador</span></div>}</div>
          <div className="status-line"><span className="status-dot"/>{message}</div>
          <input ref={inputRef} type="file" accept="video/*" hidden onChange={e => loadFile(e.target.files?.[0])}/>
          <div className="timeline-card">
            <div className="timeline-title"><div><Scissors size={16}/><b>Recortar video</b></div><span>{file ? fmt(duration) + ' min:seg' : 'Sin clips'}</span></div>
            {file ? <div className="trim-controls">
              <label>INICIO <input type="number" min="0" max={Math.max(0,duration)} step="0.1" value={start} onChange={e => setStart(Math.max(0,Math.min(Number(e.target.value),duration)))}/> <small>seg</small></label>
              <label>FINAL <input type="number" min="0" max={duration} step="0.1" value={end} onChange={e => setEnd(Math.max(0,Math.min(Number(e.target.value),duration)))}/> <small>seg</small></label>
              <button className="secondary-button export-button" disabled={exporting || end <= start} onClick={exportClip}>{exporting ? <><Pause size={15}/> Exportando…</> : <><Download size={15}/> Exportar recorte</>}</button>
              <p>Duración del recorte: {Math.max(0,end-start).toFixed(1)} segundos. La exportación se realiza en tiempo real y genera WebM.</p>
            </div> : <div className="track-empty">Importa un video para activar el recorte.</div>}
          </div>
        </section>
        <aside className="tools-column">
          <div className="section-heading"><div><span className="eyebrow">CAJA DE HERRAMIENTAS</span><h2>Herramientas IA</h2></div><Sparkles size={19} className="sparkle"/></div>
          <div className="tool-grid">{tools.map(({id,label,icon:Icon}) => <button key={id} className={activeTool===id?'tool-card active':'tool-card'} onClick={() => setActiveTool(id)}><span className="tool-icon"><Icon size={19}/></span><span>{label}</span></button>)}</div>
          <div className="tool-detail"><div className="detail-icon"><active.icon size={20}/></div><span className="eyebrow">HERRAMIENTA SELECCIONADA</span><h3>{active.label}</h3><p>{active.note}</p><button className="secondary-button" disabled>{activeTool === 'cut' ? 'Usa los controles de recorte' : 'Próximamente'}</button></div>
          <div className="coming-card"><ImagePlus size={18}/><div><b>Generación de video</b><span>En investigación · modelos abiertos</span></div></div>
          <div className="coming-card"><AudioLines size={18}/><div><b>Audio y subtítulos IA</b><span>Próximos módulos</span></div></div>
        </aside>
      </div>
      <footer className="footer"><span>OAXACA AI · Hecho para crear, no para cobrar.</span><span>Procesamiento local primero <i>●</i></span></footer>
    </section>
  </main>;
}
