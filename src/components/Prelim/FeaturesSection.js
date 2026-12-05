import React, { useEffect, useId, useRef, useState } from 'react'
import { FiArrowUpRight, FiKey, FiPause, FiPlay } from 'react-icons/fi'
import { HiOutlineShieldCheck } from 'react-icons/hi'
import propertyImage from '../../assets/img/featured2.jpg'
import './FeaturesSection.css'

function FeaturesPreview({ variant }) {
  const visualRef = useRef(null)
  const [visible, setVisible] = useState(false)
  const [paused, setPaused] = useState(false)
  const isJourney = variant === 'journey'

  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      setVisible(true)
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting)
    }, { threshold: 0.15 })

    observer.observe(visualRef.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={visualRef}
      className={[
        'public-features-visual',
        visible && 'is-visible',
        paused && 'is-paused',
      ].filter(Boolean).join(' ')}
    >
      <div className="public-features-art" aria-hidden="true">
        <div className="public-features-disc" />
        <div className="public-features-orbit" />
        <div className="public-features-photo">
          <img src={propertyImage} alt="" loading="lazy" width="600" height="800" />
        </div>
        <div className="public-features-symbol public-features-symbol-key">
          {isJourney ? <FiArrowUpRight /> : <FiKey />}
        </div>
        <div className="public-features-symbol public-features-symbol-shield">
          <HiOutlineShieldCheck />
        </div>
        <span className="public-features-spark public-features-spark-one">+</span>
        <span className="public-features-spark public-features-spark-two">+</span>
      </div>
      <button
        type="button"
        className="public-features-motion"
        onClick={() => setPaused(value => !value)}
        aria-label={paused ? 'Play illustration animation' : 'Pause illustration animation'}
        aria-pressed={paused}
      >
        {paused ? <FiPlay aria-hidden="true" /> : <FiPause aria-hidden="true" />}
      </button>
    </div>
  )
}

/** Shared public feature section with independent content, layout and preview variants. */
function FeaturesSection({
  id,
  className = '',
  eyebrow,
  title,
  intro,
  features,
  illustrationSide = 'left',
  variant = 'discovery',
  action,
}) {
  const headingId = useId()

  return (
    <section
      id={id}
      className={`public-features public-features-${variant} public-features-visual-${illustrationSide} ${className}`}
      aria-labelledby={headingId}
    >
      <div className="public-features-inner">
        <div className="public-features-content">
          <span className="public-features-eyebrow">{eyebrow}</span>
          <h2 id={headingId} className="public-features-title">{title}</h2>
          {intro && <p className="public-features-intro">{intro}</p>}
          <ul className="public-features-list">
            {features.map(({ icon, title: featureTitle, desc }) => (
              <li className="public-features-item" key={featureTitle}>
                <span className="public-features-icon" aria-hidden="true">
                  {icon}
                </span>
                <div>
                  <h3>{featureTitle}</h3>
                  <p>{desc}</p>
                </div>
              </li>
            ))}
          </ul>
          {action && <div className="public-features-action">{action}</div>}
        </div>
        <FeaturesPreview variant={variant} />
      </div>
    </section>
  )
}

export default FeaturesSection
