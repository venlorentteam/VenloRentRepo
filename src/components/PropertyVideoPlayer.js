import React, { useEffect, useRef, useState } from 'react'
import {
  FiMaximize,
  FiPause,
  FiPlay,
  FiVolume2,
  FiVolumeX,
} from 'react-icons/fi'
import './PropertyVideoPlayer.css'

const formatTime = value => {
  if (!Number.isFinite(value)) return '0:00'

  const minutes = Math.floor(value / 60)
  const seconds = Math.floor(value % 60).toString().padStart(2, '0')
  return `${minutes}:${seconds}`
}

function PropertyVideoPlayer({
  src,
  poster = '',
  className = '',
  ariaLabel = 'Property video',
  mutedByDefault = true,
  onError,
}) {
  const containerRef = useRef(null)
  const videoRef = useRef(null)
  const hideControlsTimer = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(mutedByDefault)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [controlsVisible, setControlsVisible] = useState(true)

  const clearHideTimer = () => {
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current)
  }

  const showControls = () => {
    clearHideTimer()
    setControlsVisible(true)

    if (videoRef.current && !videoRef.current.paused) {
      hideControlsTimer.current = setTimeout(() => {
        setControlsVisible(false)
      }, 2400)
    }
  }

  const togglePlayback = async () => {
    const video = videoRef.current
    if (!video) return

    if (video.paused) {
      try {
        await video.play()
      } catch (_) {
        setControlsVisible(true)
      }
    } else {
      video.pause()
    }
  }

  const toggleMute = () => {
    const video = videoRef.current
    if (!video) return

    video.muted = !video.muted
    setMuted(video.muted)
    showControls()
  }

  const seek = event => {
    const video = videoRef.current
    if (!video) return

    video.currentTime = Number(event.target.value)
    setCurrentTime(video.currentTime)
    showControls()
  }

  const toggleFullscreen = async () => {
    const container = containerRef.current
    if (!container) return

    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (container.requestFullscreen) await container.requestFullscreen()
    } catch (_) {
      setControlsVisible(true)
    }
  }

  const handleKeyDown = event => {
    const video = videoRef.current
    if (!video) return

    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      togglePlayback()
    } else if (event.key.toLowerCase() === 'm') {
      toggleMute()
    } else if (event.key.toLowerCase() === 'f') {
      toggleFullscreen()
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      const adjustment = event.key === 'ArrowLeft' ? -5 : 5
      video.currentTime = Math.max(0, Math.min(duration, video.currentTime + adjustment))
    }
  }

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined

    setPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setMuted(mutedByDefault)
    video.muted = mutedByDefault

    return undefined
  }, [src, mutedByDefault])

  useEffect(() => {
    const video = videoRef.current
    if (!video || !('IntersectionObserver' in window)) return undefined

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !video.paused) video.pause()
    }, { threshold: 0.35 })

    observer.observe(video)
    return () => observer.disconnect()
  }, [src])

  useEffect(() => () => {
    if (hideControlsTimer.current) clearTimeout(hideControlsTimer.current)
  }, [])

  return (
    <div
      ref={containerRef}
      className={`property-video-player ${controlsVisible || !playing ? 'controls-visible' : ''} ${className}`}
      tabIndex="0"
      role="group"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      onPointerMove={showControls}
      onPointerLeave={() => playing && setControlsVisible(false)}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster || undefined}
        className="property-video-element"
        playsInline
        preload="metadata"
        muted={muted}
        onClick={togglePlayback}
        onLoadedMetadata={event => setDuration(event.currentTarget.duration || 0)}
        onTimeUpdate={event => setCurrentTime(event.currentTarget.currentTime)}
        onPlay={() => {
          setPlaying(true)
          showControls()
        }}
        onPause={() => {
          setPlaying(false)
          setControlsVisible(true)
        }}
        onEnded={() => {
          setPlaying(false)
          setCurrentTime(0)
          setControlsVisible(true)
        }}
        onError={onError}
      />

      {!playing && (
        <button
          type="button"
          className="property-video-primary-control"
          onClick={togglePlayback}
          aria-label="Play property video"
        >
          <FiPlay aria-hidden="true" />
        </button>
      )}

      <div className="property-video-controls">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={playing ? 'Pause property video' : 'Play property video'}
        >
          {playing ? <FiPause aria-hidden="true" /> : <FiPlay aria-hidden="true" />}
        </button>

        <span className="property-video-time">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <input
          type="range"
          min="0"
          max={duration || 0}
          step="0.1"
          value={Math.min(currentTime, duration || 0)}
          onChange={seek}
          aria-label="Video progress"
        />

        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? 'Unmute property video' : 'Mute property video'}
        >
          {muted ? <FiVolumeX aria-hidden="true" /> : <FiVolume2 aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="View property video fullscreen"
        >
          <FiMaximize aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default PropertyVideoPlayer
