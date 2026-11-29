import { useEffect, useRef, useState, useCallback } from 'react';
import { useLanguage } from '../hooks/useLanguage';
import {
  Loader2, ShieldCheck, Lock, Eye, AlertTriangle, Maximize, Minimize,
  Play, Pause, RotateCcw, RotateCw, Volume2, VolumeX,
} from 'lucide-react';
import api, { API_BASE, apiError } from '../api/axios';
import LmsNative, { isNative, platformName } from '../api/native';

/**
 * Protected video player.
 *  - Fetches a short-lived signed stream token (renewed before expiry) — the
 *    raw file is never exposed; the server decrypts on the fly per Range.
 *  - Intermittent dynamic watermark (name / id / timestamp), including expanded view.
 *  - Download & PiP disabled, context menu blocked, playback pauses when the
 *    tab is hidden (limits screen-capture-while-hidden and casting tricks).
 *  - On WebKit the native controls are replaced by the bar below, because
 *    Safari ignores every request to drop its full-screen and PiP buttons.
 *  - Resume: seeks to last saved position; progress heartbeat every 10s.
 *
 * Honest limitation: browsers cannot fully prevent screen recording (OS-level
 * capture, phone cameras, virtual displays). The watermark ties any leak to a
 * student identity, which is the strongest deterrent the web platform allows.
 */

/**
 * A light, moving identity mark stays visible for longer bursts. Both its
 * position and its gaps vary, while reduced-motion users get stationary bursts.
 * This identifies filmed footage; it cannot prevent an external camera.
 */
const WM_SHOW_MS = 18000;
const WM_MOVE_MS = 6000;
const WM_GAP_MIN_MS = 14000;
const WM_GAP_JITTER_MS = 8000;
const WM_FIRST_MS = 2500;
const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

// The most one `timeupdate` may credit. Ticks arrive ~4x a second, so this
// covers playback up to 8x and treats anything larger as a seek.
const MAX_STEP_SECONDS = 2;

/**
 * Whether this browser draws media controls we are not allowed to trim.
 *
 * Every lever for removing the full-screen and picture-in-picture buttons is a
 * Chromium feature: `controlsList`, `disablePictureInPicture`, and the
 * `::-webkit-media-controls-fullscreen-button` pseudo-element, which only
 * reaches Safari on the Mac. On iOS the control overlay is painted by the
 * system, outside the page, and it carries a full-screen button, a
 * picture-in-picture button and an overflow menu whatever the page asks for.
 * All three take the video out from under this component — no watermark, no
 * expand control, nothing — at exactly the moment a screen is worth filming.
 *
 * So where the controls cannot be trimmed they are switched off entirely and
 * the bar below is used instead. The question is asked of the engine, not of
 * the user agent string: every browser on iOS is WebKit underneath, Chrome
 * and Firefox included, so sniffing for Safari would miss most of them.
 *
 * Both clauses were measured rather than assumed. `controlsList` is the
 * Chromium feature this all hinges on, so a browser without it is a browser
 * whose controls we cannot trim — WebKit 605 (Safari 27) still reports it
 * missing, along with `disablePictureInPicture`, which is why a
 * picture-in-picture button appears there whatever the markup says.
 * `webkitSetPresentationMode` then covers a future Safari that adds
 * `controlsList` but keeps drawing its own full-screen and PiP buttons; it is
 * Apple-only, and current Chromium has neither it nor the old
 * `webkitEnterFullscreen`, so no Chromium build is caught by either clause.
 */
const webkitMediaUi = typeof HTMLVideoElement !== 'undefined'
  && (typeof HTMLVideoElement.prototype.webkitSetPresentationMode === 'function'
    || !('controlsList' in HTMLMediaElement.prototype));

const SKIP_SECONDS = 10;
// How long the bar stays after a tap before fading, while the video plays.
const BAR_HIDE_MS = 3400;
const STREAM_RETRY_MS = 5000;

function playbackState(video) {
  return {
    position: video.currentTime,
    paused: video.paused || video.ended,
    rate: video.playbackRate,
    muted: video.muted,
    volume: video.volume,
  };
}

/** Seconds as a clock, dropping the hours on anything under one. */
function clock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const whole = Math.floor(seconds);
  const ss = String(whole % 60).padStart(2, '0');
  const mm = Math.floor(whole / 60) % 60;
  const hh = Math.floor(whole / 3600);
  return hh ? `${hh}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}
export default function VideoPlayer({ videoId, lessonId, startAt = 0, onProgress }) {
  const videoRef = useRef(null);
  const watermarkRef = useRef(null);
  const watchedRef = useRef(0);
  const lastBeat = useRef(0);
  // Where playback was at the previous tick, so watched time can be measured
  // along the video rather than along the clock.
  const lastPos = useRef(0);
  // Kept outside React state so a media reload cannot erase the last good
  // position before loadedmetadata restores it. startAt is used only once.
  const playback = useRef({ position: Math.max(0, startAt), paused: true, rate: 1, muted: false, volume: 1 });
  const restoring = useRef(true);
  const restoreAttempts = useRef(0);
  const renewStream = useRef(null);
  const [stream, setStream] = useState(null);
  const src = stream?.url;
  const [error, setError] = useState(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [mediaError, setMediaError] = useState(false);
  const [watermark, setWatermark] = useState(null);
  const [wmPos, setWmPos] = useState({ top: '8%', left: '6%' });
  const [wmShown, setWmShown] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  // The watch allowance, as the server last reported it. null for staff, and
  // for a student while the platform limit is switched off.
  const [views, setViews] = useState(null);
  const [blocked, setBlocked] = useState(false);
  // Playback mirrored into state, for the controls this component draws itself
  // on WebKit. Nothing else reads it, so it stays unset everywhere else.
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [waiting, setWaiting] = useState(false);
  const [barShown, setBarShown] = useState(true);
  const hideTimer = useRef(null);
  const { t } = useLanguage();

  /**
   * The control bar fades while the video plays and returns on a tap — what
   * iOS's own player does, so it is what a student expects. It stays put
   * whenever playback is stopped: a paused screen with no controls on it
   * reads as broken rather than as tidy.
   */
  const holdBar = useCallback(() => {
    clearTimeout(hideTimer.current);
    setBarShown(true);
  }, []);
  const revealBar = useCallback(() => {
    clearTimeout(hideTimer.current);
    setBarShown(true);
    hideTimer.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setBarShown(false);
    }, BAR_HIDE_MS);
  }, []);
  useEffect(() => () => clearTimeout(hideTimer.current), []);

  useEffect(() => {
    if (!isNative || platformName() !== 'ios') return undefined;
    let active = true;
    let listener;
    LmsNative.addListener('screenRecordingChanged', ({ captured }) => {
      if (captured) {
        playback.current.paused = true;
        videoRef.current?.pause();
      }
    }).then((handle) => {
      if (active) listener = handle;
      else handle.remove();
    }).catch(() => {});
    return () => { active = false; listener?.remove(); };
  }, []);

  const fetchToken = useCallback(async (signal) => {
    const { data } = await api.post(`/videos/${videoId}/token`, undefined, { signal, timeout: 15000 });
    // Every token issue re-counts the allowance, so the strip below the video
    // stays honest as the student watches rather than only at first load.
    if (!signal?.aborted) setViews(data.viewLimit ? { remaining: data.viewsRemaining, limit: data.viewLimit } : null);
    const ttl = (Number(data.expiresInSeconds) || 300) * 1000;
    return {
      url: `${API_BASE}/videos/${videoId}/stream?token=${encodeURIComponent(data.token)}`,
      renewAfterMs: Math.max(1000, ttl - Math.min(60000, ttl / 5)),
    };
  }, [videoId]);

  // Initial token + watermark payload. State is only set from the async
  // continuation; callers remount the player with key={videoId} to reset it.
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    // Deferred by a tick: fetchToken() reports the watch allowance back into
    // state, and setting state straight from an effect body is what the
    // react-hooks rule forbids.
    const timer = setTimeout(() => {
      setError(null);
      Promise.all([fetchToken(controller.signal), api.get('/videos/watermark/me', { signal: controller.signal, timeout: 15000 })])
        .then(([fresh, wm]) => {
          if (cancelled) return;
          setStream(fresh);
          if (wm.data.enabled) setWatermark(wm.data.lines);
        })
        .catch((err) => {
          if (cancelled) return;
          // Out of views is not a failure to report as one — it is a rule the
          // student needs explained, so it gets its own panel.
          if (err.response?.data?.code === 'VIDEO_VIEW_LIMIT') setBlocked(true);
          else setError(apiError(err, 'Could not load video'));
        });
    }, 0);
    return () => { cancelled = true; controller.abort(); clearTimeout(timer); };
  }, [videoId, fetchToken, loadAttempt]);

  // A new URL is a new media resource. Capture state AFTER the request, then
  // restore it once the replacement has metadata and its seek completes.
  // A failed request keeps the working source and retries before expiry.
  useEffect(() => {
    if (!stream || blocked) return undefined;
    let cancelled = false;
    let pending = false;
    let timer;
    const controller = new AbortController();
    const renew = async () => {
      if (pending || cancelled) return;
      pending = true;
      clearTimeout(timer);
      try {
        const fresh = await fetchToken(controller.signal);
        const video = videoRef.current;
        if (cancelled || !video) return;
        if (!restoring.current && video.readyState > 0 && !video.error) {
          playback.current = playbackState(video);
        }
        if (document.hidden) playback.current.paused = true;
        restoring.current = true;
        restoreAttempts.current = 0;
        setWaiting(true);
        setMediaError(false);
        setStream(fresh);
      } catch (err) {
        if (cancelled) return;
        if (err.response?.data?.code === 'VIDEO_VIEW_LIMIT') {
          playback.current.paused = true;
          videoRef.current?.pause();
          setBlocked(true);
        } else {
          timer = setTimeout(renew, STREAM_RETRY_MS);
        }
      } finally { pending = false; }
    };
    renewStream.current = renew;
    timer = setTimeout(renew, stream.renewAfterMs);
    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timer);
      renewStream.current = null;
    };
  }, [stream, blocked, fetchToken]);

  // Show the watermark in bursts, each at a fresh random position so cropping a
  // fixed corner never removes it. Runs while paused too — a still photograph of
  // a paused frame should carry the same risk of catching the mark.
  useEffect(() => {
    if (!watermark) return undefined;
    let timer;
    let movement;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function move() {
      const frame = videoRef.current?.getBoundingClientRect();
      const mark = watermarkRef.current?.getBoundingClientRect();
      const maxTop = frame?.height ? Math.max(6, 94 - ((mark?.height || 50) / frame.height) * 100) : 65;
      const maxLeft = frame?.width ? Math.max(5, 95 - ((mark?.width || 130) / frame.width) * 100) : 50;
      setWmPos({ top: `${6 + Math.random() * (maxTop - 6)}%`, left: `${5 + Math.random() * (maxLeft - 5)}%` });
    }
    function show() {
      move();
      setWmShown(true);
      if (!reducedMotion) movement = setInterval(move, WM_MOVE_MS);
      timer = setTimeout(hide, WM_SHOW_MS);
    }
    function hide() {
      clearInterval(movement);
      setWmShown(false);
      timer = setTimeout(show, WM_GAP_MIN_MS + Math.random() * WM_GAP_JITTER_MS);
    }
    timer = setTimeout(show, WM_FIRST_MS);
    return () => { clearTimeout(timer); clearInterval(movement); };
  }, [watermark]);

  useEffect(() => {
    if (!isExpanded) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setIsExpanded(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isExpanded]);

  /**
   * WebKit's ways of taking the video out from under this component.
   *
   * Each one ends with the video painting alone — the watermark, the expand
   * control and everything else here gone, at exactly the moment a screen is
   * worth filming. Switching off the native controls removes the buttons that
   * offered it, but not the routes themselves: a pinch-out gesture on the
   * video enters full screen with no control involved, and the presentation
   * API can be reached whether or not anything on screen calls it.
   *
   * AirPlay: `x-webkit-airplay="deny"` removes the route picker, so the video
   * cannot be sent to a television where this overlay does not follow it.
   * Mirroring is a different path, and the iOS app already covers its window.
   *
   * Picture in picture: the video would float above the app, unmarked, and
   * keep playing while the student is somewhere else entirely — so it is put
   * straight back inline, and paused if that refuses.
   *
   * Fullscreen: leave again the moment it begins, and switch on the expanded
   * layout above instead — the same filled screen, with the watermark still on
   * it. Expanding first means there is no flash of the small player on the way
   * back. If leaving does not take, the video is playing unmarked, so it
   * stops: a surprising pause is the cheaper mistake.
   *
   * Keyed to `src` because the element below only exists once there is one.
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    video.setAttribute('x-webkit-airplay', 'deny');
    video.setAttribute('disableremoteplayback', '');
    // A pinch is WebKit's own route into full screen and no event can refuse
    // it — `webkitbeginfullscreen` fires once the decision is already made.
    // These refuse the *gesture* instead, before it is recognised as one, and
    // `touch-action: pan-y` on the element says the same thing to the
    // compositor while leaving the page scrollable. Whether WebKit routes its
    // video pinch through them is undocumented and untested on a device, so
    // they are a first line and never the guard: the bounce below is.
    const swallowGesture = (event) => event.preventDefault();
    video.addEventListener('gesturestart', swallowGesture);
    video.addEventListener('gesturechange', swallowGesture);
    let check;
    const onBegin = () => {
      setIsExpanded(true);
      try { video.webkitExitFullscreen?.(); } catch { /* the check below covers it */ }
      clearTimeout(check);
      check = setTimeout(() => {
        if (video.webkitDisplayingFullscreen) video.pause();
      }, 600);
    };
    const onEnd = () => clearTimeout(check);
    // Either picture-in-picture API starting is treated the same way: back
    // inline, and failing that paused, because the thing to stop is unmarked
    // playback rather than any particular API.
    const onPip = () => {
      try {
        if (typeof video.webkitSetPresentationMode === 'function') {
          video.webkitSetPresentationMode('inline');
        } else if (document.pictureInPictureElement === video) {
          document.exitPictureInPicture().catch(() => video.pause());
        }
      } catch { video.pause(); }
    };
    const onPresentation = () => {
      if (video.webkitPresentationMode === 'picture-in-picture') onPip();
    };
    video.addEventListener('webkitbeginfullscreen', onBegin);
    video.addEventListener('webkitendfullscreen', onEnd);
    video.addEventListener('webkitpresentationmodechanged', onPresentation);
    video.addEventListener('enterpictureinpicture', onPip);
    return () => {
      clearTimeout(check);
      video.removeEventListener('gesturestart', swallowGesture);
      video.removeEventListener('gesturechange', swallowGesture);
      video.removeEventListener('webkitbeginfullscreen', onBegin);
      video.removeEventListener('webkitendfullscreen', onEnd);
      video.removeEventListener('webkitpresentationmodechanged', onPresentation);
      video.removeEventListener('enterpictureinpicture', onPip);
    };
  }, [src]);

  // Pause when tab hidden
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        playback.current.paused = true;
        videoRef.current?.pause();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Progress heartbeat
  const heartbeat = useCallback(async (position) => {
    if (!lessonId) return;
    const delta = watchedRef.current;
    watchedRef.current = 0;
    try {
      await api.post(`/videos/${videoId}/progress`, {
        lessonId, positionSeconds: Math.floor(position), watchedDelta: Math.floor(delta),
      });
      onProgress?.(position);
    } catch { /* non-fatal */ }
  }, [videoId, lessonId, onProgress]);

  /**
   * Reaching the end is the moment a view is earned, so it is also the moment
   * the counter above would otherwise start lying — the token that set it was
   * issued before the watch. Ask again once the final heartbeat has landed.
   * The player itself stays put: someone who has just finished watching should
   * not have the video yanked out from under them, and the next visit shows
   * the locked panel anyway.
   */
  const finish = useCallback(async (position) => {
    await heartbeat(position);
    try {
      const { data } = await api.post(`/videos/${videoId}/token`);
      setViews(data.viewLimit ? { remaining: data.viewsRemaining, limit: data.viewLimit } : null);
    } catch (err) {
      if (err.response?.data?.code === 'VIDEO_VIEW_LIMIT') {
        setViews((v) => (v ? { ...v, remaining: 0 } : v));
      }
    }
  }, [heartbeat, videoId]);

  const restoreTarget = (video) => {
    const raw = Math.max(0, playback.current.position);
    return Number.isFinite(video.duration) ? Math.min(raw, video.duration) : raw;
  };

  const completeRestore = (video) => {
    if (!restoring.current || video.readyState < 1 || video.seeking) return;
    const target = restoreTarget(video);
    // WebKit/iOS Safari can ignore or defer currentTime assignment at
    // HAVE_METADATA (readyState === 1) before the initial frame/seekable range
    // settles, leaving currentTime at 0 with seeking === false. Wait until
    // readyState >= 2 and re-apply the seek rather than overwriting position = 0.
    if (target > 1.5 && Math.abs(video.currentTime - target) > 1.5) {
      if (video.readyState < 2) return;
      if (restoreAttempts.current < 3) {
        restoreAttempts.current += 1;
        try {
          video.currentTime = target;
          if (video.seeking || Math.abs(video.currentTime - target) > 1.5) return;
        } catch {
          return;
        }
      }
    }
    restoring.current = false;
    restoreAttempts.current = 0;
    playback.current.position = video.currentTime;
    lastPos.current = video.currentTime;
    setCurrent(video.currentTime);
    if (!playback.current.paused && !document.hidden && !video.ended) {
      if (video.readyState >= 2) setWaiting(false);
      video.play().then(() => {
        setWaiting(false);
      }).catch(() => {
        // iOS may require another tap after an interruption. Keep the restored
        // position and offer Play, rather than silently starting from zero.
        playback.current.paused = true;
        setPlaying(false);
        setWaiting(false);
        holdBar();
      });
    } else {
      setWaiting(false);
    }
  };

  const onLoadedMetadata = (event) => {
    const video = event.currentTarget;
    const saved = playback.current;
    restoring.current = true;
    restoreAttempts.current = 0;
    setDuration(Number.isFinite(video.duration) ? video.duration : 0);
    try {
      video.playbackRate = saved.rate;
      video.muted = saved.muted;
      video.volume = saved.volume;
      video.currentTime = restoreTarget(video);
      lastPos.current = video.currentTime;
      setCurrent(video.currentTime);
      completeRestore(video);
    } catch {
      setMediaError(true);
      setWaiting(false);
      holdBar();
    }
  };

  /**
   * Watched time, measured along the video.
   *
   * `timeupdate` fires about four times a second of *wall clock*, so counting
   * ticks would credit someone watching at 2x with half of what they actually
   * saw — and the allowance is meant to count whole viewings of the material,
   * not minutes spent in front of it. Taking the distance playback moved
   * instead credits the video's own seconds at any speed.
   *
   * Only forward movement counts, and only a step small enough to be playback:
   * a bigger jump is a seek, and dragging the scrubber to the end must never
   * earn a view.
   */
  const onTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || video.readyState === 0 || video.seeking) return;
    if (restoring.current) {
      const target = restoreTarget(video);
      if (target > 1.5 && Math.abs(video.currentTime - target) > 1.5) {
        if (video.readyState >= 2 && restoreAttempts.current < 3) {
          restoreAttempts.current += 1;
          try { video.currentTime = target; } catch { /* wait for seeked/canplay */ }
        }
        return;
      }
      if (!video.paused && video.readyState >= 2) {
        restoring.current = false;
        restoreAttempts.current = 0;
      }
    }
    if (restoring.current) return;
    const position = video.currentTime;
    const advanced = position - lastPos.current;
    lastPos.current = position;
    playback.current.position = position;
    // Only the bar below reads this, and only WebKit draws that bar — so no
    // other browser re-renders four times a second for nothing.
    if (webkitMediaUi) setCurrent(position);
    if (video.paused) return;
    if (advanced > 0 || video.readyState >= 3) {
      setWaiting((wasWaiting) => (wasWaiting ? false : wasWaiting));
    }
    if (advanced > 0 && advanced <= MAX_STEP_SECONDS) watchedRef.current += advanced;
    if (Date.now() - lastBeat.current > 10000) {
      lastBeat.current = Date.now();
      heartbeat(position);
    }
  };

  /*
    The controls this component draws on WebKit. Each one nudges the element
    and lets the element's own events settle the state, so the bar can never
    disagree with the video — including when something other than a tap moves
    it, such as the heartbeat swapping in a renewed stream URL.
  */
  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (restoring.current) {
      playback.current.paused = !playback.current.paused;
      setPlaying(!playback.current.paused);
      if (playback.current.paused) {
        video.pause();
        setWaiting(false);
      } else {
        completeRestore(video);
      }
      revealBar();
      return;
    }
    if (video.paused) {
      video.play().then(() => {
        if (video.readyState >= 3) setWaiting(false);
      }).catch(() => {});
    } else {
      video.pause();
      setWaiting(false);
    }
    revealBar();
  };
  const skip = (seconds) => {
    const video = videoRef.current;
    if (!video) return;
    const end = Number.isFinite(video.duration) ? video.duration : video.currentTime;
    seekTo(Math.min(Math.max((restoring.current ? playback.current.position : video.currentTime) + seconds, 0), end));
  };
  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    // `muted` is the only part of volume a phone lets a page touch; the
    // loudness itself belongs to the hardware buttons.
    video.muted = !video.muted;
    revealBar();
  };
  const seekTo = (value) => {
    const video = videoRef.current;
    if (!video) return;
    playback.current.position = value;
    video.currentTime = value;
    setCurrent(value);
    revealBar();
  };

  if (blocked) {
    return (
      <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl bg-surface-900 px-6 text-center">
        <Lock size={26} className="text-amber-400" aria-hidden="true" />
        <p className="text-sm font-semibold text-white">{t('video.limitReached')}</p>
        <p className="max-w-sm text-xs leading-relaxed text-surface-400">{t('video.limitHint')}</p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-xl bg-surface-900 px-4 text-center text-sm text-rose-400">
        <p>{error}</p>
        <button type="button" className="rounded-lg bg-white/10 px-4 py-2 font-semibold text-white" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>
          {t('video.retry')}
        </button>
      </div>
    );
  }
  if (!src) {
    return (
      <div className="flex aspect-video items-center justify-center rounded-xl bg-surface-900">
        <Loader2 className="animate-spin text-primary-400" size={32} />
      </div>
    );
  }

  const spent = views && views.remaining <= 0;
  const lastView = views && views.remaining === 1;

  return (
    <>
    <div
      className={`select-none overflow-hidden bg-black ${
        isExpanded
          ? 'fixed inset-0 z-[70] flex h-[100dvh] w-screen items-center justify-center rounded-none'
          : 'relative aspect-video w-full rounded-xl'}`}
      style={isExpanded ? {
        paddingTop: 'var(--safe-top)',
        paddingBottom: 'var(--safe-bottom)',
        paddingInlineStart: 'var(--safe-left)',
        paddingInlineEnd: 'var(--safe-right)',
      } : undefined}
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        ref={videoRef}
        src={src}
        controls={!webkitMediaUi}
        controlsList="nofullscreen nodownload noremoteplayback noplaybackrate"
        disablePictureInPicture
        playsInline
        className={`lesson-video ${isExpanded ? 'h-full w-full object-contain' : 'aspect-video w-full'}`}
        onClick={revealBar}
        onTimeUpdate={onTimeUpdate}
        onLoadedMetadata={onLoadedMetadata}
        onLoadedData={(e) => completeRestore(e.currentTarget)}
        onEmptied={() => { restoring.current = true; restoreAttempts.current = 0; setWaiting(true); }}
        onDurationChange={(e) => setDuration(Number.isFinite(e.target.duration) ? e.target.duration : 0)}
        onSeeked={(e) => {
          const video = e.currentTarget;
          if (restoring.current) {
            completeRestore(video);
          } else {
            playback.current = playbackState(video);
            if (video.readyState >= 2) setWaiting(false);
          }
          lastPos.current = video.currentTime;
          setCurrent(video.currentTime);
        }}
        onPlay={() => {
          if (document.hidden) {
            playback.current.paused = true;
            videoRef.current?.pause();
            return;
          }
          if (!restoring.current) playback.current.paused = false;
          setPlaying(true);
          if (videoRef.current?.readyState >= 3) setWaiting(false);
          revealBar();
        }}
        onPlaying={() => { setWaiting(false); setMediaError(false); }}
        onCanPlay={(e) => { completeRestore(e.currentTarget); setWaiting(false); }}
        onCanPlayThrough={(e) => { completeRestore(e.currentTarget); setWaiting(false); }}
        onProgress={(e) => {
          if (!e.currentTarget.paused && e.currentTarget.readyState >= 3) {
            setWaiting((was) => (was ? false : was));
          }
        }}
        onWaiting={() => {
          const video = videoRef.current;
          // Spurious waiting events in WebKit during playback adjustments or
          // frame drops should not flag buffering if the element still has
          // future playable data ready.
          if (video && video.readyState >= 3) return;
          setWaiting(true);
        }}
        onStalled={() => {
          // `stalled` is a download socket event (W3C HTMLMediaElement),
          // fired when the media network fetch pauses or socket becomes idle.
          // On WebKit/Safari, this fires routinely when the forward buffer is full
          // during smooth, uninterrupted playback. Playback starvation is signaled
          // by `waiting`. Never set waiting here.
        }}
        onError={() => { setMediaError(true); setWaiting(false); holdBar(); }}
        onRateChange={(e) => {
          setSpeed(e.currentTarget.playbackRate);
          if (!restoring.current) playback.current.rate = e.currentTarget.playbackRate;
        }}
        onVolumeChange={(e) => {
          const video = e.currentTarget;
          setMuted(video.muted);
          if (!restoring.current) {
            playback.current.muted = video.muted;
            playback.current.volume = video.volume;
          }
        }}
        onPause={(e) => {
          if (restoring.current || e.currentTarget.readyState === 0) return;
          playback.current = playbackState(e.currentTarget);
          setPlaying(false);
          setWaiting(false);
          holdBar();
          heartbeat(e.currentTarget.currentTime);
        }}
        onEnded={(e) => {
          if (restoring.current) return;
          playback.current = playbackState(e.currentTarget);
          setPlaying(false);
          setWaiting(false);
          holdBar();
          finish(e.currentTarget.duration || 0);
        }}
      />
      {mediaError && (
        <div role="alert" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-black/85 px-5 text-center text-sm text-white">
          <p>{t('video.playbackError')}</p>
          <button type="button" className="rounded-lg bg-white/15 px-4 py-2 font-semibold" onClick={() => renewStream.current?.()}>
            {t('video.retry')}
          </button>
        </div>
      )}
      {waiting && !mediaError && (
        <div role="status" className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/40 text-sm text-white">
          <Loader2 className="animate-spin" size={22} aria-hidden="true" />
          <span>{t('video.buffering')}</span>
        </div>
      )}
      {/* WebKit's controls are off, so these are the controls. Everything the
          native bar offered that is not here — full screen, picture in
          picture, AirPlay, the overflow menu — was a way out of this
          component, and leaving it out is the point. */}
      {webkitMediaUi && (
        <>
          {/* Fixed to LTR for the same reason as the scrubber: these move
              playback along the time axis, and that axis does not flip. Let
              the row mirror and "forward" lands on the left while the
              progress it controls still fills to the right. */}
          <div
            dir="ltr"
            className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-7 transition-opacity duration-300 ${
              barShown ? 'opacity-100' : 'opacity-0'}`}
          >
            <button
              type="button"
              onClick={() => skip(-SKIP_SECONDS)}
              aria-label={t('video.back10')}
              title={t('video.back10')}
              className="pointer-events-auto rounded-full bg-black/40 p-2.5 text-white transition-colors hover:bg-black/65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <RotateCcw size={24} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={t(playing ? 'video.pause' : 'video.play')}
              title={t(playing ? 'video.pause' : 'video.play')}
              className="pointer-events-auto rounded-full bg-black/55 p-3.5 text-white shadow-lg transition-colors hover:bg-black/75 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {waiting && playing
                ? <Loader2 size={28} className="animate-spin" aria-hidden="true" />
                : playing ? <Pause size={28} aria-hidden="true" /> : <Play size={28} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => skip(SKIP_SECONDS)}
              aria-label={t('video.forward10')}
              title={t('video.forward10')}
              className="pointer-events-auto rounded-full bg-black/40 p-2.5 text-white transition-colors hover:bg-black/65 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <RotateCw size={24} aria-hidden="true" />
            </button>
          </div>
          <div
            className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/65 to-transparent px-3 pb-2 pt-7 transition-opacity duration-300 ${
              barShown ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            style={isExpanded ? {
              bottom: 'var(--safe-bottom)',
              paddingInlineStart: 'calc(var(--safe-left) + 0.75rem)',
              paddingInlineEnd: 'calc(var(--safe-right) + 0.75rem)',
            } : undefined}
          >
            {/* Time runs left to right in Arabic as well: the scrubber is a
                clock rather than a sentence, and a mirrored one reads as
                rewinding. The two readings are isolated so the bidi algorithm
                cannot pull a colon across into the wrong number. */}
            <div dir="ltr" className="flex items-center gap-2.5">
              <span className="bidi-isolate w-10 shrink-0 text-end text-[11px] tabular-nums text-white/80">{clock(current)}</span>
              <input
                type="range"
                className="video-scrubber min-w-0 flex-1"
                min={0}
                max={duration || 0}
                step="any"
                value={duration ? Math.min(current, duration) : 0}
                disabled={!duration}
                aria-label={t('video.seek')}
                aria-valuetext={`${clock(current)} / ${clock(duration)}`}
                onChange={(e) => seekTo(Number(e.target.value))}
                style={{ '--played': `${duration ? (Math.min(current, duration) / duration) * 100 : 0}%` }}
              />
              <span className="bidi-isolate w-10 shrink-0 text-[11px] tabular-nums text-white/80">{clock(duration)}</span>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={t(muted ? 'video.unmute' : 'video.mute')}
                title={t(muted ? 'video.unmute' : 'video.mute')}
                aria-pressed={muted}
                className="shrink-0 rounded-lg p-1 text-white/85 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>
        </>
      )}
      <div className="absolute end-3 top-3 z-20 flex items-center gap-2"
        onFocusCapture={revealBar}
        style={isExpanded ? {
          top: 'calc(var(--safe-top) + 0.75rem)',
          insetInlineEnd: 'calc(var(--safe-right) + 0.75rem)',
        } : undefined}>
        <select aria-label={t('video.speed')} value={speed} dir="ltr"
          onChange={(event) => {
            const rate = Number(event.target.value);
            if (!PLAYBACK_SPEEDS.includes(rate)) return;
            playback.current.rate = rate;
            if (videoRef.current) {
              videoRef.current.playbackRate = rate;
              if ('preservesPitch' in videoRef.current) videoRef.current.preservesPitch = true;
            }
            setSpeed(rate);
            revealBar();
          }}
          className="min-h-10 max-w-28 rounded-lg border border-white/20 bg-black/60 py-2 ps-2 pe-1 text-xs font-semibold text-white shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:min-h-0">
          {PLAYBACK_SPEEDS.map((rate) => <option key={rate} value={rate} className="bg-surface-900 text-white">
            {rate === 1 ? t('video.speedNormal') : `${rate}×`}
          </option>)}
        </select>
        <button
        type="button"
        onClick={() => setIsExpanded((expanded) => !expanded)}
        aria-label={t(isExpanded ? 'video.collapse' : 'video.expand')}
        title={t(isExpanded ? 'video.collapse' : 'video.expand')}
        aria-pressed={isExpanded}
        className="min-h-10 rounded-lg bg-black/60 p-2 text-white/90 shadow transition-colors hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-0"
      >
        {isExpanded ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}
      </button>
      </div>
      {watermark && (
        <div
          ref={watermarkRef}
          aria-hidden="true"
          className={`pointer-events-none absolute z-10 max-w-[45%] break-words rounded bg-black/20 px-2 py-1 text-[10px] leading-tight text-white/60 transition-opacity duration-700 sm:text-[11px] ${
            wmShown ? 'opacity-100' : 'opacity-0'}`}
          style={wmPos}
        >
          {watermark.map((line, i) => <div key={i} dir="auto" className="line-clamp-2 break-words">{line}</div>)}
          <div>{new Date().toLocaleString()}</div>
        </div>
      )}
      {/* Sits clear of whichever control bar is in use, and above the home
          indicator once expanded. It outlives the bar's fade on purpose: the
          mark is a statement about the stream, not a control. */}
      <div
        dir="ltr"
        className="pointer-events-none absolute z-10 flex items-center gap-1 rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-white/50"
        style={{
          bottom: isExpanded ? 'calc(var(--safe-bottom) + 3.75rem)' : '3.75rem',
          insetInlineEnd: isExpanded ? 'calc(var(--safe-right) + 0.75rem)' : '0.75rem',
        }}
      >
        <ShieldCheck size={11} /> Protected stream
      </div>
    </div>

    {/* The allowance, stated before it runs out rather than at the moment it
        does. A view is whole-video watch time, so the hint says so — nobody
        should think opening the page cost them one. */}
    {views && (
      <div className={`mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg px-3 py-2 text-xs ${
        lastView || spent
          ? 'bg-amber-50 text-amber-800 dark:bg-amber-900/25 dark:text-amber-200'
          : 'bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-300'
      }`}>
        {lastView || spent ? <AlertTriangle size={13} className="shrink-0" /> : <Eye size={13} className="shrink-0" />}
        <span className="bidi-isolate font-semibold">
          {spent ? t('video.limitReached')
            : lastView ? t('video.lastView')
            : t('video.viewsLeft', { count: views.remaining, limit: views.limit })}
        </span>
        <span className="text-[11px] opacity-80">{spent ? t('video.limitHint') : t('video.viewsHint')}</span>
      </div>
    )}
    </>
  );
}
