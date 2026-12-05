import React from 'react'
import { Link } from 'react-router-dom'
import { IoArrowForward, IoHomeOutline, IoSearchOutline } from 'react-icons/io5'
import { RiHome6Line } from 'react-icons/ri'
import { FiHelpCircle, FiCompass } from 'react-icons/fi'
import LandingPageHeader from '../components/Prelim/LandingPageHeader'
import PrelimFooter from '../components/Prelim/PrelimFooter'
import { useAuth } from '../context/AuthProvider'
import '../assets/css/global.css'
import './NoMatch.css'

function NoMatch() {
  const { user } = useAuth()

  return (
    <div className="nomatch-page">
      <LandingPageHeader />

      <main className="nomatch-main" aria-labelledby="nomatch-title">
        <div className="nomatch-hero">
          <div className="nomatch-illustration" aria-hidden="true">
            <div className="nomatch-orbit" />
            <div className="nomatch-code">
              <span>4</span>
              <div className="nomatch-house">
                <RiHome6Line />
              </div>
              <span>4</span>
            </div>
            <span className="nomatch-sign">A little off the map</span>
          </div>

          <div className="nomatch-copy">
            <p className="nomatch-eyebrow">404 · PAGE NOT FOUND</p>
            <h1 id="nomatch-title">Let’s find your way home.</h1>
            <p className="nomatch-description">
              This page may have moved, or the link may be incorrect.
              Your next place is still out there. Let’s get you back to exploring.
            </p>

            <div className="nomatch-actions">
              <Link className="nomatch-button nomatch-button-primary" to="/">
                <IoHomeOutline aria-hidden="true" />
                Back to home
              </Link>
              <Link
                className="nomatch-button nomatch-button-secondary"
                to={user ? '/search' : '/#listings'}
              >
                <IoSearchOutline aria-hidden="true" />
                Explore properties
              </Link>
            </div>
          </div>
        </div>

        <nav className="nomatch-resources" aria-label="Helpful destinations">
          <Link className="nomatch-resource" to="/help">
            <FiHelpCircle className="nomatch-resource-icon" aria-hidden="true" />
            <span>
              <strong>Need a hand?</strong>
              <span>Find answers in our Help Centre.</span>
            </span>
            <IoArrowForward aria-hidden="true" />
          </Link>
          <Link className="nomatch-resource" to={user ? '/dashboard' : '/about'}>
            <FiCompass className="nomatch-resource-icon" aria-hidden="true" />
            <span>
              <strong>{user ? 'Return to your dashboard' : 'New to VenloRent?'}</strong>
              <span>
                {user ? 'Pick up where you left off.' : 'Get to know your property marketplace.'}
              </span>
            </span>
            <IoArrowForward aria-hidden="true" />
          </Link>
        </nav>
      </main>

      <PrelimFooter />
    </div>
  )
}

export default NoMatch
