/**
 * 《潜川·庐江》 Main Director Controller, Interactive Craft Workbench & HD Video Exporter
 */

import { LujiangVisualEngine } from './shader-engine.js';
import { LujiangAudioScore } from './audio-score.js';

export const CHAPTERS = [
  {
    id: 'chaohu',
    navLabel: '潜川破晓',
    durationSec: 15,
    image: './assets/scene-1-chaohu.jpg',
    title: '八百里巢湖破晓，水天共一色',
    subtitle: '北枕巢湖浩渺烟波，白石天河汇入黄陂湖万顷芦荡，一叶扁舟划开皖中晨光。',
    narration: '如果心灵需要一次归航，不妨望向皖中。北枕八百里巢湖，水脉纵横，古称潜川。黄陂湖的白鹭掠过晨雾，一叶扁舟，摇醒了庐江的千年晨昏。',
    kenBurns: { from: 'scale(1.02) translate3d(0%, 0%, 0)', to: 'scale(1.11) translate3d(-1.5%, -1%, 0)' }
  },
  {
    id: 'yefu',
    navLabel: '剑火琴心',
    durationSec: 16,
    image: './assets/scene-2-yefu.jpg',
    title: '冶父山炉火千年，故里琴音犹在',
    subtitle: '欧冶子铸剑池铁骨铮铮，东吴周公瑾雅量高致，山风钟声里尽是刚柔并济的风流。',
    narration: '江北小九华，云涌冶父山。春秋欧冶子在此淬火铸剑，三国周公瑾自此束发远征。当炉火化作漫天星芒，指尖轻拂琴弦，曲有误，周郎顾。',
    kenBurns: { from: 'scale(1.09) translate3d(1.2%, 0.8%, 0)', to: 'scale(1.01) translate3d(-0.8%, -0.6%, 0)' }
  },
  {
    id: 'tangchi',
    navLabel: '汉汤氤氲',
    durationSec: 15,
    image: './assets/scene-3-tangchi.jpg',
    title: '汤池一脉涌汉唐，松风洗尘嚣',
    subtitle: '六十三度天然涌泉自汉代流淌至今，隐于翠竹苍松之间，以大地暖意抚平岁月风霜。',
    narration: '走过金戈铁马，自有温汤养心。华东第一泉汤池，自汉代涌流至今。松林竹海之间热气蒸腾，将一身风尘交给温润泉水，万物皆慢。',
    kenBurns: { from: 'scale(1.02) translate3d(-1%, 0.6%, 0)', to: 'scale(1.10) translate3d(1.2%, -0.8%, 0)' }
  },
  {
    id: 'changchong',
    navLabel: '翠岭春毫',
    durationSec: 15,
    image: './assets/scene-4-tea.jpg',
    title: '十里长冲云雾起，春毫入盏香',
    subtitle: '高山云雾孕育白云春毫嫩芽，白墙黛瓦隐入万亩茶海竹林，在云里安凹安放乡愁。',
    narration: '十里长冲，茶山叠翠。高山云雾滋养出国家地理标志名茶白云春毫。白墙黛瓦隐于竹海，在云里安凹推窗见山，一盏新茶，便是江南春色。',
    kenBurns: { from: 'scale(1.10) translate3d(0.8%, -0.8%, 0)', to: 'scale(1.02) translate3d(-1.0%, 0.6%, 0)' }
  },
  {
    id: 'homecoming',
    navLabel: '烟火吾乡',
    durationSec: 14,
    image: null, // Pure living WebGL2 Night-Ink & Golden Lantern Finale Stage
    title: '天地灵秀地，自在慢庐江',
    subtitle: '矾山红窑映晚照，黄屯龙灯舞长街，咬一口顶心点红的小红头，潜川归处是吾乡。',
    narration: '从矾山千年红窑的暮色，到正月黄屯龙灯的欢腾，再到那一口香甜酥松的庐江小红头。山水为骨，人文为魂。中国合肥庐江，等你归来。',
    kenBurns: null
  }
];

const LANDMARKS = {
  chaohu: {
    title: '北境湖光：巢湖南岸与黄陂湖湿地',
    coords: '31°34′N · 117°28′E',
    chapterIdx: 0,
    desc: '庐江坐拥巢湖南岸绵长湖岸线，白石天河蜿蜒入湖。县域中东部的黄陂湖湿地近四百平方公里，秋冬万鸟翔集，所产黄陂湖大闸蟹青壳白肚、膏满黄肥。',
    highlights: '白石天河入湖口 · 黄陂湖候鸟湿地 · 湖鲜渔火'
  },
  yefu: {
    title: '中东雄峰：冶父山国家森林公园',
    coords: '31°18′N · 117°22′E',
    chapterIdx: 1,
    desc: '素有江北小九华之誉。春秋铸剑鼻祖欧冶子曾在此开山炼剑，山间犹存铸剑池古迹；峰顶伏虎寺与实际禅寺古木参天，云海翻涌时钟声回荡百里。',
    highlights: '欧冶子铸剑池 · 伏虎古刹钟声 · 万亩竹海云涛'
  },
  zhouyu: {
    title: '潜川文脉：周瑜故里与潜川古城',
    coords: '31°15′N · 117°17′E',
    chapterIdx: 1,
    desc: '东吴大都督周瑜生于庐江舒城故地，城东周瑜文化园与城西小乔墓遥相守望。千年潜川书院弦歌不绝，毛义奉檄孝行天下，滋养出重情尚义的庐江民风。',
    highlights: '周瑜墓园 · 小乔墓 · 潜川书院文脉'
  },
  tangchi: {
    title: '西境暖脉：汤池温泉旅游度假区',
    coords: '31°18′N · 117°04′E',
    chapterIdx: 2,
    desc: '享誉江淮的华东第一泉，天然出露水温常年达六十三摄氏度以上，富含偏硅酸、锶、氟等十余种微量元素。自汉代设汤池以来，文人墨客沐汤咏叹不绝。',
    highlights: '一号古泉眼 · 松林露天泡池 · 相思林溪谷'
  },
  changchong: {
    title: '西南茶谷：十里长冲与云里安凹',
    coords: '31°14′N · 117°02′E',
    chapterIdx: 3,
    desc: '夹山蕻与二姑尖群峰环抱，山涧云雾常年萦绕，盛产白云春毫名茶。昔日静谧山村蜕变为云里安凹等诗意乡居，推门即是层叠茶垄与清澈溪流。',
    highlights: '白云春毫核心产区 · 云里安凹乡居 · 山谷星空步道'
  },
  fanshan: {
    title: '南境传奇：庐南川藏线与千年矾都',
    coords: '31°03′N · 117°19′E',
    chapterIdx: 4,
    desc: '沿一百二十公里庐南川藏线盘山穿林，抵达拥有近一千四百年明矾采炼史的矾山镇。八大红砖竖窑巍然耸立，生态修复后的矾花源让千年工业遗存焕发新生。',
    highlights: '矾山八大红砖竖窑 · 庐南川藏线盘山道 · 黄山寨竹海'
  }
};

class PromoDirector {
  constructor() {
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.glCanvas = document.getElementById('gl-stage');
    this.fxCanvas = document.getElementById('fx-stage');
    this.engine = new LujiangVisualEngine({
      glCanvas: this.glCanvas,
      fxCanvas: this.fxCanvas,
      reducedMotion: this.reducedMotion
    });

    this.audio = new LujiangAudioScore();
    this.engine.onStringPluck = (idx, nx) => {
      this.audio.pluckInteractiveString(idx, nx);
      this._flashGuqinHint();
    };

    this.chapterIdx = 0;
    this.chapterElapsed = 0;
    this.totalDuration = CHAPTERS.reduce((acc, c) => acc + c.durationSec, 0);
    this.isPlaying = !this.reducedMotion;
    this.narrationEnabled = false;
    this.perfHudVisible = false;
    this.lastTick = performance.now();

    // MediaRecorder state
    this.recorder = null;
    this.recordedChunks = [];
    this.isRecording = false;

    this._cacheDom();
    this._bindEvents();
    this._applyChapter(0, true);
    this._initWorkbench();
    this._initXiaohongtouSeal();

    this.engine.start();
    this._startTimelineLoop();
  }

  _cacheDom() {
    this.header = document.getElementById('site-header');
    this.heroSection = document.getElementById('cinema-hero');
    this.slides = Array.from(document.querySelectorAll('.cinema-plate'));
    this.finaleBackdrop = document.getElementById('finale-ink-backdrop');
    this.titleEl = document.getElementById('cinema-title');
    this.subtitleEl = document.getElementById('cinema-subtitle');
    this.guqinHint = document.getElementById('guqin-hint');

    this.playBtn = document.getElementById('btn-play');
    this.playIcon = document.getElementById('icon-play-state');
    this.playLabel = document.getElementById('label-play-state');

    this.chapterTabs = Array.from(document.querySelectorAll('.chapter-seg-btn'));
    this.chapterFills = Array.from(document.querySelectorAll('.chapter-seg-fill'));
    this.timeReadout = document.getElementById('time-readout');

    this.soundBtn = document.getElementById('btn-sound');
    this.navSoundBtn = document.getElementById('nav-btn-sound');
    this.voiceBtn = document.getElementById('btn-voice');
    this.recordBtn = document.getElementById('btn-record');
    this.fullscreenBtn = document.getElementById('btn-fullscreen');
    this.perfBtn = document.getElementById('btn-perf');
    this.perfPanel = document.getElementById('perf-hud');
    this.perfFps = document.getElementById('perf-fps');
    this.perfMs = document.getElementById('perf-ms');
    this.perfBackend = document.getElementById('perf-backend');
    this.perfParticles = document.getElementById('perf-particles');
  }

  _bindEvents() {
    // Scrolled header surface separation
    window.addEventListener('scroll', () => {
      if (window.scrollY > 44) {
        this.header.classList.add('is-scrolled');
      } else {
        this.header.classList.remove('is-scrolled');
      }
    }, { passive: true });

    window.addEventListener('resize', () => {
      this.engine.resize();
      if (this.resizeBrewCanvas) this.resizeBrewCanvas();
    });

    // Pause GPU simulation when scrolled completely past cinema hero
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        this.engine.setVisible(entry.isIntersecting);
      });
    }, { threshold: 0.04 });
    io.observe(this.heroSection);

    // Pointer interaction on cinema stage
    this.heroSection.addEventListener('pointermove', (e) => {
      const rect = this.heroSection.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      this.engine.onPointerMove(nx, ny);
    });

    // Play / Pause control (WCAG 2.2.2 compliant; omits aria-pressed since label changes)
    this.playBtn.addEventListener('click', () => {
      this.setPlaying(!this.isPlaying);
    });

    // Segmented chapter scrubber
    this.chapterTabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        this.goToChapter(idx, true);
      });
    });

    // Sound toggle (both player bar & top nav)
    const handleSoundToggle = async () => {
      const active = await this.audio.toggleSound();
      this.audio.setPlayback(this.isPlaying);
      this._syncSoundButtons(active);
      if (active && this.chapterIdx === 1) {
        this.engine.triggerGuqinChord();
      }
    };
    this.soundBtn.addEventListener('click', handleSoundToggle);
    this.navSoundBtn.addEventListener('click', handleSoundToggle);

    // Poetic voiceover toggle (Web Speech API zh-CN)
    this.voiceBtn.addEventListener('click', async () => {
      this.narrationEnabled = !this.narrationEnabled;
      this.voiceBtn.setAttribute('aria-pressed', String(this.narrationEnabled));
      this.voiceBtn.textContent = this.narrationEnabled ? '旁白：开' : '诗意旁白';
      if (this.narrationEnabled) {
        if (!this.audio.isEnabled) {
          const active = await this.audio.toggleSound(true);
          this.audio.setPlayback(this.isPlaying);
          this._syncSoundButtons(active);
        }
        this._speakCurrentChapter();
      } else if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    });

    // Fullscreen toggle
    this.fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        this.heroSection.requestFullscreen?.();
      } else {
        document.exitFullscreen?.();
      }
    });

    // Performance benchmark HUD toggle
    this.perfBtn.addEventListener('click', () => {
      this.perfHudVisible = !this.perfHudVisible;
      this.perfBtn.setAttribute('aria-pressed', String(this.perfHudVisible));
      this.perfPanel.hidden = !this.perfHudVisible;
    });

    // HD WebM Promo Video Recording
    this.recordBtn.addEventListener('click', () => {
      if (this.isRecording) {
        this._stopRecording();
      } else {
        this._startRecording();
      }
    });

    // Interactive Lujiang Topographic Map nodes (pointer + keyboard accessible)
    const mapNodes = document.querySelectorAll('[data-landmark]');
    mapNodes.forEach((node) => {
      const activate = () => {
        const key = node.getAttribute('data-landmark');
        this._selectLandmark(key, node);
      };
      node.addEventListener('click', activate);
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });

    const jumpChapterBtn = document.getElementById('btn-jump-chapter');
    if (jumpChapterBtn) {
      jumpChapterBtn.addEventListener('click', () => {
        const targetIdx = Number(jumpChapterBtn.getAttribute('data-target-chapter') || 0);
        this.heroSection.scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth' });
        this.goToChapter(targetIdx, true);
        this.setPlaying(true);
      });
    }

    // Heritage Guqin interactive chord button
    const heritagePluckBtn = document.getElementById('btn-pluck-guqin');
    if (heritagePluckBtn) {
      heritagePluckBtn.addEventListener('click', async () => {
        if (!this.audio.isEnabled) {
          const active = await this.audio.toggleSound(true);
          this.audio.setPlayback(this.isPlaying);
          this._syncSoundButtons(active);
        }
        const notes = [0, 3, 5, 7, 8, 10, 11];
        notes.forEach((scaleIdx, i) => {
          setTimeout(() => {
            this.audio.playGuqinNote(this.audio.scale[scaleIdx], 0.22, 1.025, (i - 3) * 0.2);
          }, i * 135);
        });
        this._renderMiniGuqinWave();
      });
    }
  }

  _syncSoundButtons(active) {
    this.soundBtn.setAttribute('aria-pressed', String(active));
    this.navSoundBtn.setAttribute('aria-pressed', String(active));
    this.soundBtn.textContent = active ? '配乐：开' : '古琴配乐';
    this.navSoundBtn.textContent = active ? '潜川琴音 · 奏响中' : '开启琴音';
  }

  setPlaying(playing) {
    this.isPlaying = playing;
    this.engine.setPlaying(playing);
    this.audio.setPlayback(playing);

    this.playLabel.textContent = playing ? '暂停放映' : '播放宣传片';
    this.playIcon.innerHTML = playing
      ? '<rect x="5" y="4" width="3.5" height="12" rx="1"></rect><rect x="11.5" y="4" width="3.5" height="12" rx="1"></rect>'
      : '<path d="M5.5 3.8L16.2 10L5.5 16.2V3.8Z"></path>';

    this.heroSection.classList.toggle('is-paused', !playing);
    if (!playing && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  goToChapter(index, resetTimer = true) {
    const clamped = ((index % CHAPTERS.length) + CHAPTERS.length) % CHAPTERS.length;
    if (resetTimer) this.chapterElapsed = 0;
    this._applyChapter(clamped, false);
  }

  _applyChapter(index, initial = false) {
    this.chapterIdx = index;
    const ch = CHAPTERS[index];

    // Update photographic plates & finale backdrop
    this.slides.forEach((imgEl, i) => {
      const isCurrent = i === index;
      imgEl.classList.toggle('is-active', isCurrent);
      if (isCurrent && !this.reducedMotion && ch.kenBurns) {
        imgEl.animate([
          { transform: ch.kenBurns.from },
          { transform: ch.kenBurns.to }
        ], {
          duration: ch.durationSec * 1000,
          easing: 'ease-out',
          fill: 'forwards'
        });
      }
    });

    this.finaleBackdrop.classList.toggle('is-active', index === 4);

    // Poetic headline & subtitle entrance
    if (!initial && !this.reducedMotion) {
      this.titleEl.animate([
        { opacity: 0, transform: 'translateY(12px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      this.subtitleEl.animate([
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 620, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    this.titleEl.textContent = ch.title;
    this.subtitleEl.textContent = ch.subtitle;

    // Show interactive Guqin prompt subtly during Act II (剑火琴心)
    this.guqinHint.hidden = index !== 1;
    if (index === 1 && !initial) {
      this.engine.triggerGuqinChord();
    }

    // Update segmented tablist state
    this.chapterTabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.classList.toggle('is-current', selected);
      if (i < index) {
        this.chapterFills[i].style.transform = 'scaleX(1)';
      } else if (i > index) {
        this.chapterFills[i].style.transform = 'scaleX(0)';
      }
    });

    this.engine.setChapter(index);
    if (!initial) {
      this.audio.setChapter(index);
      if (this.narrationEnabled && this.isPlaying) {
        this._speakCurrentChapter();
      }
    }
  }

  _speakCurrentChapter() {
    if (!('speechSynthesis' in window) || !this.narrationEnabled) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(CHAPTERS[this.chapterIdx].narration);
    utter.lang = 'zh-CN';
    utter.rate = 0.92;
    utter.pitch = 0.98;
    window.speechSynthesis.speak(utter);
  }

  _flashGuqinHint() {
    if (!this.guqinHint || this.guqinHint.hidden) return;
    this.guqinHint.textContent = '琴弦已拨动 · 曲有误，周郎顾';
  }

  _startTimelineLoop() {
    const step = (now) => {
      const dt = Math.min(0.1, (now - this.lastTick) * 0.001);
      this.lastTick = now;

      if (this.isPlaying) {
        this.chapterElapsed += dt;
        const curDur = CHAPTERS[this.chapterIdx].durationSec;

        if (this.chapterElapsed >= curDur) {
          this.chapterElapsed = 0;
          const next = (this.chapterIdx + 1) % CHAPTERS.length;
          if (this.isRecording && next === 0) {
            this._stopRecording();
          }
          this._applyChapter(next, false);
        }
      }

      // Update active chapter progress fill & global timestamp
      const curDur = CHAPTERS[this.chapterIdx].durationSec;
      const ratio = Math.min(1, this.chapterElapsed / curDur);
      if (this.chapterFills[this.chapterIdx]) {
        this.chapterFills[this.chapterIdx].style.transform = `scaleX(${ratio.toFixed(3)})`;
      }

      let elapsedBefore = 0;
      for (let i = 0; i < this.chapterIdx; i++) elapsedBefore += CHAPTERS[i].durationSec;
      const totalElapsed = Math.min(this.totalDuration, elapsedBefore + this.chapterElapsed);
      this.timeReadout.textContent = `${this._fmtTime(totalElapsed)} / ${this._fmtTime(this.totalDuration)}`;

      // Update live performance benchmark HUD if open
      if (this.perfHudVisible) {
        const st = this.engine.stats;
        this.perfFps.textContent = `${st.fps} FPS`;
        this.perfMs.textContent = `${st.frameTimeMs.toFixed(2)} ms`;
        this.perfBackend.textContent = st.backend;
        this.perfParticles.textContent = `${st.particles} 粒子`;
      }

      // Composite frame if recording WebM promo video
      if (this.isRecording && this.recordCtx) {
        this._drawCompositeRecordFrame();
      }

      requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  }

  _fmtTime(sec) {
    const s = Math.floor(sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // In-browser 1280x720 60fps WebM Promo Video Recorder (visuals + shaders + subtitles + Guqin audio)
  async _startRecording() {
    if (!window.MediaRecorder) return;
    if (!this.audio.isEnabled) {
      const active = await this.audio.toggleSound(true);
      this._syncSoundButtons(active);
    }
    this.setPlaying(true);

    this.recordCanvas = document.createElement('canvas');
    this.recordCanvas.width = 1280;
    this.recordCanvas.height = 720;
    this.recordCtx = this.recordCanvas.getContext('2d');

    const videoStream = this.recordCanvas.captureStream(30);
    const audioStream = this.audio.getAudioStream();
    if (audioStream) {
      audioStream.getAudioTracks().forEach((t) => videoStream.addTrack(t));
    }

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';

    this.recordedChunks = [];
    this.recorder = new MediaRecorder(videoStream, { mimeType: mime, videoBitsPerSecond: 6000000 });
    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
    };
    this.recorder.onstop = () => {
      const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = '潜川庐江-宣传短片.webm';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    this.isRecording = true;
    this.recorder.start(250);
    this.recordBtn.textContent = '停止并下载';
    this.recordBtn.classList.add('is-recording');
  }

  _stopRecording() {
    if (!this.isRecording || !this.recorder) return;
    this.isRecording = false;
    this.recorder.stop();
    this.recordBtn.textContent = '导出短片';
    this.recordBtn.classList.remove('is-recording');
  }

  _drawCompositeRecordFrame() {
    const ctx = this.recordCtx;
    const W = 1280;
    const H = 720;
    ctx.fillStyle = '#0B1114';
    ctx.fillRect(0, 0, W, H);

    const activeImg = this.slides[this.chapterIdx];
    if (activeImg && activeImg.complete && activeImg.naturalWidth > 0) {
      const zoom = 1.03 + (this.chapterElapsed / CHAPTERS[this.chapterIdx].durationSec) * 0.06;
      const dw = W * zoom;
      const dh = H * zoom;
      ctx.drawImage(activeImg, (W - dw) * 0.5, (H - dh) * 0.5, dw, dh);
    }

    ctx.drawImage(this.glCanvas, 0, 0, W, H);
    ctx.drawImage(this.fxCanvas, 0, 0, W, H);

    // Cinema typography overlay
    const ch = CHAPTERS[this.chapterIdx];
    ctx.fillStyle = 'rgba(246, 243, 236, 0.96)';
    ctx.font = '700 44px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(ch.title, W / 2, H - 128);

    ctx.fillStyle = 'rgba(228, 224, 214, 0.88)';
    ctx.font = '400 20px "Noto Sans SC", sans-serif';
    ctx.fillText(ch.subtitle, W / 2, H - 84);
  }

  _selectLandmark(key, clickedNode) {
    const info = LANDMARKS[key];
    if (!info) return;

    document.querySelectorAll('[data-landmark]').forEach((el) => {
      el.classList.toggle('is-selected', el.getAttribute('data-landmark') === key);
    });

    document.getElementById('landmark-title').textContent = info.title;
    document.getElementById('landmark-coords').textContent = info.coords;
    document.getElementById('landmark-desc').textContent = info.desc;
    document.getElementById('landmark-highlights').textContent = info.highlights;

    const jumpBtn = document.getElementById('btn-jump-chapter');
    if (jumpBtn) {
      jumpBtn.setAttribute('data-target-chapter', String(info.chapterIdx));
      jumpBtn.textContent = `在宣传片中观看「${CHAPTERS[info.chapterIdx].navLabel}」`;
    }

    // Move SVG pulse ring to clicked map marker
    if (clickedNode && clickedNode.hasAttribute('data-cx')) {
      const cx = clickedNode.getAttribute('data-cx');
      const cy = clickedNode.getAttribute('data-cy');
      const ring = document.getElementById('map-focus-ring');
      if (ring) {
        ring.setAttribute('cx', cx);
        ring.setAttribute('cy', cy);
      }
    }
  }

  // Stage B: Interactive Baiyun Chunhao Brewing & Tangchi Thermal Spring Workbench
  _initWorkbench() {
    const modeRadios = document.querySelectorAll('input[name="craft-mode"]');
    const teaPanel = document.getElementById('panel-tea');
    const springPanel = document.getElementById('panel-spring');
    const tempSlider = document.getElementById('tea-temp-slider');
    const tempReadout = document.getElementById('tea-temp-readout');
    const teaNote = document.getElementById('tea-sensory-note');

    const springSlider = document.getElementById('spring-depth-slider');
    const springReadout = document.getElementById('spring-temp-readout');
    const springNote = document.getElementById('spring-mineral-note');

    const canvas = document.getElementById('craft-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    let currentMode = 'tea';
    let waterTemp = 82;
    let springDepth = 1450;

    const leaves = Array.from({ length: 26 }, (_, i) => ({
      x: 0.22 + (i / 26) * 0.56 + (Math.random() - 0.5) * 0.04,
      y: 0.25 + Math.random() * 0.52,
      len: 15 + Math.random() * 11,
      tilt: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * Math.PI * 2,
      sinkBias: Math.random()
    }));

    const bubbles = Array.from({ length: 34 }, () => ({
      x: 0.14 + Math.random() * 0.72,
      y: Math.random(),
      r: 1.5 + Math.random() * 3.8,
      speed: 0.14 + Math.random() * 0.28
    }));

    this.resizeBrewCanvas = () => {
      const r = canvas.getBoundingClientRect();
      if (!r.width) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    this.resizeBrewCanvas();

    const updateTeaCopy = (t) => {
      tempReadout.textContent = `${t}°C`;
      if (t < 79) {
        teaNote.textContent = '水温偏低：芽叶舒展略缓，幽兰毫香清浅，适宜细品头道清甜。';
      } else if (t <= 86) {
        teaNote.textContent = '黄金水温：银针芽尖在杯中直立沉浮，汤色嫩绿清亮，高山板栗香与兰花香交融。';
      } else {
        teaNote.textContent = '水温偏高：茶多酚析出加快，汤色转黄绿，滋味浓酽回甘迅猛，宜快出汤。';
      }
    };

    const updateSpringCopy = (depth) => {
      const computedTemp = (24 + (depth / 1800) * 41.5).toFixed(1);
      springReadout.textContent = `地下 ${depth} 米 · ${computedTemp}°C`;
      if (depth < 700) {
        springNote.textContent = '浅层裂隙带：山涧雨水下渗与围岩初步换热，富含溶解氧与碳酸氢钙。';
      } else if (depth <= 1550) {
        springNote.textContent = '汉汤主储热层：偏硅酸、锶、氟离子充分溶滤，泉水沿断裂带自涌出露达 63.2°C。';
      } else {
        springNote.textContent = '深部花岗岩热源带：大地热流持续传导加温，造就汤池千年不竭的天然暖脉。';
      }
    };

    tempSlider?.addEventListener('input', (e) => {
      waterTemp = Number(e.target.value);
      updateTeaCopy(waterTemp);
    });

    springSlider?.addEventListener('input', (e) => {
      springDepth = Number(e.target.value);
      updateSpringCopy(springDepth);
    });

    modeRadios.forEach((radio) => {
      radio.addEventListener('change', (e) => {
        currentMode = e.target.value;
        const isTea = currentMode === 'tea';
        teaPanel.hidden = !isTea;
        springPanel.hidden = isTea;
      });
    });

    let craftVisible = false;
    const craftObserver = new IntersectionObserver((entries) => {
      craftVisible = entries[0].isIntersecting;
      if (craftVisible) requestAnimationFrame(drawWorkbench);
    }, { threshold: 0.05 });
    craftObserver.observe(canvas);

    const drawWorkbench = (ts) => {
      const t = ts * 0.001;
      const w = canvas.clientWidth || 520;
      const h = canvas.clientHeight || 340;
      ctx.clearRect(0, 0, w, h);

      if (currentMode === 'tea') {
        // Celadon & Xuan glass tea vessel simulation
        const heatFactor = (waterTemp - 75) / 20; // 0..1
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        const greenShift = Math.round(196 - heatFactor * 22);
        grad.addColorStop(0, '#F7F5EE');
        grad.addColorStop(0.28, `rgba(218, ${greenShift + 32}, 188, 0.48)`);
        grad.addColorStop(1, `rgba(156, ${greenShift}, 122, 0.76)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Glass cup rim & subtle liquid meniscus
        const cupLeft = w * 0.16;
        const cupRight = w * 0.84;
        const waterLine = h * 0.22;
        ctx.strokeStyle = 'rgba(38, 68, 52, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cupLeft, h * 0.12);
        ctx.lineTo(cupLeft + 18, h * 0.88);
        ctx.quadraticCurveTo(w * 0.5, h * 0.94, cupRight - 18, h * 0.88);
        ctx.lineTo(cupRight, h * 0.12);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(72, 118, 86, 0.35)';
        ctx.beginPath();
        ctx.ellipse(w * 0.5, waterLine, (cupRight - cupLeft) * 0.48, 8, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Upright suspended Baiyun Chunhao silver-green tea buds (雀舌银针直立沉浮)
        leaves.forEach((lf) => {
          const buoyancy = this.reducedMotion ? 0 : Math.sin(t * (0.9 + heatFactor * 0.9) + lf.phase) * 0.06;
          const targetY = 0.34 + lf.sinkBias * (0.42 - heatFactor * 0.12) + buoyancy;
          const lx = lf.x * w;
          const ly = targetY * h;

          ctx.save();
          ctx.translate(lx, ly);
          // Optimal ~82C makes buds stand gracefully upright
          const uprightness = 1 - Math.min(1, Math.abs(waterTemp - 82) / 14) * 0.55;
          ctx.rotate(lf.tilt * (1.2 - uprightness * 0.85));

          const budGrad = ctx.createLinearGradient(0, -lf.len, 0, lf.len);
          budGrad.addColorStop(0, '#EBF2DF'); // 白毫银尖
          budGrad.addColorStop(0.45, '#7BA86E');
          budGrad.addColorStop(1, '#3D6B48');
          ctx.fillStyle = budGrad;
          ctx.beginPath();
          ctx.moveTo(0, -lf.len);
          ctx.quadraticCurveTo(3.4, -lf.len * 0.2, 1.8, lf.len * 0.8);
          ctx.lineTo(0, lf.len);
          ctx.lineTo(-1.8, lf.len * 0.8);
          ctx.quadraticCurveTo(-3.4, -lf.len * 0.2, 0, -lf.len);
          ctx.fill();
          ctx.restore();
        });

        // Rising tea aroma mist ribbons above meniscus
        ctx.strokeStyle = `rgba(110, 145, 118, ${0.14 + heatFactor * 0.22})`;
        ctx.lineWidth = 2;
        for (let m = 0; m < 3; m++) {
          const mx = w * (0.36 + m * 0.14);
          ctx.beginPath();
          ctx.moveTo(mx, waterLine - 4);
          const wave = this.reducedMotion ? 0 : Math.sin(t * 1.8 + m) * 12;
          ctx.bezierCurveTo(mx + wave, waterLine - 28, mx - wave, waterLine - 52, mx + wave * 0.5, 12);
          ctx.stroke();
        }
      } else {
        // Tangchi Geothermal Fault Cross-Section & Rising 63.2°C Mineral Plume
        const depthNorm = (springDepth - 300) / 1500;
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#1B3A38');
        grad.addColorStop(0.55, '#16282B');
        grad.addColorStop(1, `rgb(${Math.round(68 + depthNorm * 95)}, ${Math.round(38 + depthNorm * 32)}, 28)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Geological strata lines
        ctx.strokeStyle = 'rgba(235, 226, 210, 0.14)';
        ctx.lineWidth = 1;
        for (let s = 1; s <= 5; s++) {
          const sy = (s / 6) * h;
          ctx.beginPath();
          ctx.moveTo(0, sy);
          ctx.quadraticCurveTo(w * 0.45, sy + (s % 2 === 0 ? 16 : -14), w, sy + 6);
          ctx.stroke();
        }

        // Depth probe marker line
        const probeY = (0.18 + depthNorm * 0.72) * h;
        ctx.strokeStyle = 'rgba(238, 178, 108, 0.78)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(24, probeY);
        ctx.lineTo(w - 24, probeY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Rising mineral thermal bubbles along vertical fault conduit
        bubbles.forEach((b) => {
          if (!this.reducedMotion) {
            b.y -= b.speed * 0.012 * (0.7 + depthNorm);
            if (b.y < 0.04) b.y = 0.96;
          }
          const bx = (0.5 + (b.x - 0.5) * 0.48 + Math.sin(b.y * 8 + t) * 0.025) * w;
          const by = b.y * h;
          ctx.fillStyle = b.y > 0.65
            ? 'rgba(246, 178, 104, 0.55)'
            : 'rgba(182, 232, 222, 0.52)';
          ctx.beginPath();
          ctx.arc(bx, by, b.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if (craftVisible && !this.reducedMotion) {
        requestAnimationFrame(drawWorkbench);
      }
    };

    requestAnimationFrame(drawWorkbench);
  }

  _renderMiniGuqinWave() {
    const svgWave = document.getElementById('heritage-guqin-lines');
    if (!svgWave || this.reducedMotion) return;
    svgWave.animate([
      { transform: 'scaleY(1)' },
      { transform: 'scaleY(1.18)' },
      { transform: 'scaleY(0.92)' },
      { transform: 'scaleY(1)' }
    ], { duration: 540, easing: 'ease-out' });
  }

  // Stage C: Interactive "点朱砂" on Lujiang Xiaohongtou non-heritage pastry
  _initXiaohongtouSeal() {
    const btn = document.getElementById('btn-dot-cinnabar');
    const dot = document.getElementById('xiaohongtou-cinnabar-dot');
    const status = document.getElementById('xiaohongtou-status');
    if (!btn || !dot) return;

    let count = 1;
    const blessings = [
      '朱砂一点鸿运当头，油糖酥香满潜川。',
      '再点朱砂岁岁安康，归家年味暖心房。',
      '三点朱砂万事顺遂，庐江风物最相思。'
    ];

    btn.addEventListener('click', () => {
      if (!this.reducedMotion) {
        dot.animate([
          { transform: 'scale(0.4)', opacity: 0.4 },
          { transform: 'scale(1.32)', opacity: 1 },
          { transform: 'scale(1)', opacity: 1 }
        ], { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      }
      if (this.audio.isEnabled) {
        this.audio.playGuqinNote(this.audio.scale[10], 0.16, 1.0);
      }
      status.textContent = blessings[count % blessings.length];
      count++;
    });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new PromoDirector();
});
