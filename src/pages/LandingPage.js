import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './LandingPage.css'
import FeaturesSection from '../components/Prelim/FeaturesSection'
import { CtaBanner, PrelimFooter, LandingPageHeader } from '../exports'
import { useAuth } from "../context/AuthProvider"

import coupleImage from '../assets/img/VenloRent-Couple-Hugging.png'
import coupleImage2 from '../assets/img/VenloRent-Selfie-1.png'

// Icons (react-icons)
import { RiVerifiedBadgeFill } from 'react-icons/ri'
import { GrLocation } from 'react-icons/gr'
import { FiSearch, FiArrowRight, FiX } from 'react-icons/fi'
import { BiBed, BiBath } from 'react-icons/bi'
import { MdApartment } from 'react-icons/md'
import { HiOutlineShieldCheck } from 'react-icons/hi'
import { TbHomeSearch } from 'react-icons/tb'
import { LuBuilding2 } from 'react-icons/lu' 

// Auth gate modal
function AuthGateModal({ onClose, user }) {
  return (
    <div className="authgate-overlay" onClick={onClose}>
      <div className="authgate-modal" onClick={e => e.stopPropagation()}>
        <button className="authgate-close" onClick={onClose} aria-label="Close">
          <FiX />
        </button>

        {/* Illustration */}
        <div className="authgate-illustration">
          <svg viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="gate-svg">
            <rect x="20" y="40" width="120" height="70" rx="8" fill="var(--primary-color)" fillOpacity="0.12" />
            <path d="M80 20L110 45H50L80 20Z" fill="var(--primary-color)" fillOpacity="0.6" />
            <rect x="60" y="70" width="40" height="40" rx="4" fill="var(--primary-color)" fillOpacity="0.25" />
            <circle cx="80" cy="90" r="8" fill="var(--primary-color)" fillOpacity="0.8" />
            <path d="M77 90L79 92L83 88" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>


        <h2 className="authgate-title">Sign in to continue</h2>
        <p className="authgate-text">
          Create a free account or log in to view full property details, contact agents, and more.
        </p>

        <div className="authgate-actions">
          <Link to="/register" className="btn btn-primary authgate-btn">
            Create Free Account
          </Link>
          { user ?
            <Link to="/dashboard" className="btn btn-outline authgate-btn">
              Dashboard
            </Link>
            :
            <Link to="/login" className="btn btn-outline authgate-btn">
              Log In
            </Link>
          }
        </div>

        <p className="authgate-note">No credit card required · Free to browse</p>
      </div>
    </div>
  )
}

// Featured Property Card
function FeaturedCard({ property, onGate }) {
  return (
    <div className="featured-card" onClick={onGate}>
      <div className="featured-card-img-wrap">
        <img src={property.image} alt={property.title} className="featured-card-img" loading="lazy" />
        <span className={`featured-badge ${property.category === 'For Sale' ? 'badge-sale' : property.category === 'Shortlet' ? 'badge-shortlet' : 'badge-rent'}`}>
          {property.category}
        </span>
        <div className="featured-card-overlay">
          <span className="view-listing-btn">View Listing <FiArrowRight /></span>
        </div>
      </div>

      <div className="featured-card-body">
        <div className="featured-card-price">
          ₦{property.price}
          {property.category === 'For Rent' && <span>/yr</span>}
        </div>
        <h3 className="featured-card-title">{property.title}</h3>
        <div className="featured-card-location">
          <GrLocation />
          <span>{property.location}</span>
        </div>
        <div className="featured-card-meta">
          <span><BiBed /> {property.beds} Beds</span>
          <span><BiBath /> {property.baths} Baths</span>
          <span><MdApartment /> {property.type}</span>
        </div>
        <div className="featured-card-agent">
          <img src={property.agentAvatar} alt={property.agentName} className="agent-avatar" />
          <span className="agent-name">{property.agentName}</span>
          {property.verified && <RiVerifiedBadgeFill className="verified-icon" />}
        </div>
      </div>
    </div>
  )
}

// ==================================
//  Main Landing Page Component
// ==================================
function LandingPage() {
  const { user } = useAuth()
  const [showAuthGate, setShowAuthGate] = useState(false)
  const [activeTab, setActiveTab] = useState('rent')
  const [heroLocation, setHeroLocation] = useState('')
  const [heroListingType, setHeroListingType] = useState('rent')
  const navigate = useNavigate()

  const searchProperties = (location = heroLocation) => {
    const params = new URLSearchParams({ listingType: heroListingType })
    if (location.trim()) params.set('location', location.trim())
    navigate('/search?' + params.toString())
  }

  const handleHeroSearch = event => {
    event.preventDefault()
    searchProperties()
  }

  const openGate = () => setShowAuthGate(true)
  const closeGate = () => setShowAuthGate(false)

  const featuredProperties = [
    {
      id: 1,
      image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80',
      category: 'For Rent',
      price: '1,200,000',
      title: 'Luxury 3-Bedroom Apartment',
      location: 'Maitama, Abuja',
      beds: 3, baths: 2, type: 'Apartment',
      agentAvatar: 'https://i.pravatar.cc/100?img=12',
      agentName: 'Emeka Realty',
      verified: true,
    },
    {
      id: 2,
      image: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=600&q=80',
      category: 'For Rent',
      price: '850,000',
      title: 'Modern 4-Bedroom Duplex',
      location: 'Benin, Edo',
      beds: 4, baths: 3, type: 'Duplex',
      agentAvatar: 'https://i.pravatar.cc/100?img=25',
      agentName: 'Ade Properties',
      verified: true,
    },
    {
      id: 3,
      image: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=600&q=80',
      category: 'For Rent',
      price: '700,000',
      title: 'Cozy 2-Bedroom Flat',
      location: 'Garki, Abuja',
      beds: 2, baths: 1, type: 'Flat',
      agentAvatar: 'https://i.pravatar.cc/100?img=33',
      agentName: 'Grace Homes',
      verified: false,
    },
    {
      id: 4,
      image: 'https://images.unsplash.com/photo-1565182999561-18d7dc61c393?w=600&q=80',
      category: 'Shortlet',
      price: '45,000',
      title: 'Furnished Studio, City View',
      location: 'Victoria Island, Lagos',
      beds: 1, baths: 1, type: 'Studio',
      agentAvatar: 'https://i.pravatar.cc/100?img=47',
      agentName: 'Lagos Stays',
      verified: true,
    },
    {
      id: 5,
      image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600&q=80',
      category: 'For Sale',
      price: '45,000,000',
      title: 'Elegant 3-Bed Terrace',
      location: 'Gwarinpa, Abuja',
      beds: 3, baths: 2, type: 'Terrace',
      agentAvatar: 'https://i.pravatar.cc/100?img=55',
      agentName: 'Crown Realtors',
      verified: true,
    },
    {
      id: 6,
      image: 'https://images.unsplash.com/photo-1628144688607-c373d8e3f31b?w=600&q=80',
      category: 'For Rent',
      price: '900,000',
      title: 'Spacious Mini Flat',
      location: 'Awka, Anambra',
      beds: 2, baths: 1, type: 'Mini Flat',
      agentAvatar: 'https://i.pravatar.cc/100?img=60',
      agentName: 'Nnamdi Homes',
      verified: false,
    },
  ]

  const filtered = activeTab === 'all'
    ? featuredProperties
    : activeTab === 'rent'
      ? featuredProperties.filter(p => p.category === 'For Rent')
      : activeTab === 'buy'
        ? featuredProperties.filter(p => p.category === 'For Sale')
        : featuredProperties.filter(p => p.category === 'Shortlet')

  return (
    <div className="landing-page">
      {/* Import Landing Navgation */}
      <LandingPageHeader />
      {/* HERO */}
      <section className="hero-section" aria-labelledby="hero-heading">
        <div className="hero-blob hero-blob-1" aria-hidden="true" />
        <div className="hero-blob hero-blob-2" aria-hidden="true" />

        <div className="hero-content">
          <div className="hero-badge">
            {/* <TbHomeSearch aria-hidden="true" /> */}
            {/* <span>Your next chapter starts here</span> */}
          </div>
          <h1 id="hero-heading" className="hero-heading">
            Find your next
            <span className="hero-heading-accent">home in Nigeria.</span>
          </h1>
          <p className="hero-sub">
            Discover properties for rent, sale, and shortlet from verified agents, landlords, property owners, and caretakers.
          </p>

          <form className="hero-search" onSubmit={handleHeroSearch} aria-label="Find a property">
            <fieldset className="hero-search-types">
              <legend className="hero-sr-only">Property listing type</legend>
              {[
                { label: 'Rent', value: 'rent' },
                { label: 'Buy', value: 'sale' },
                { label: 'Shortlet', value: 'shortlet' },
              ].map(option => (
                <label key={option.value} className="hero-type-option">
                  <input
                    type="radio"
                    name="hero-listing-type"
                    value={option.value}
                    checked={heroListingType === option.value}
                    onChange={() => setHeroListingType(option.value)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </fieldset>

            <label htmlFor="hero-location" className="hero-location-label">
              Where would you like to live?
            </label>
            <div className="hero-search-row">
              <div className="hero-location-field">
                <GrLocation aria-hidden="true" />
                <input
                  id="hero-location"
                  type="search"
                  name="location"
                  placeholder="City or neighbourhood"
                  className="hero-search-input"
                  value={heroLocation}
                  onChange={event => setHeroLocation(event.target.value)}
                  maxLength={120}
                />
              </div>
              <button type="submit" className="hero-search-btn">
                <FiSearch aria-hidden="true" />
                Search
              </button>
            </div>
          </form>

          <div className="hero-search-tags" aria-label="Popular locations">
            <span>Explore:</span>
            {['Awka', 'Enugu', 'Lagos', 'Onitsha', 'Port Harcourt'].map(city => (
              <button
                key={city}
                type="button"
                className="search-tag"
                onClick={() => searchProperties(city)}
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        <div className="hero-illustration" aria-label="Property inspiration">
          <div className="hero-house-card hero-card-main">
            <img
              src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=700&q=80"
              alt="Contemporary home with a garden and outdoor seating"
              className="hero-house-img"
              width="700"
              height="480"
              fetchPriority="high"
            />
            <div className="hero-card-info">
              <span className="hero-card-caption">Room for your next chapter</span>
              <div className="hero-card-price">&#8358;1,200,000<small> / year</small></div>
              <div className="hero-card-loc"><GrLocation aria-hidden="true" /> Yaba, Lagos</div>
            </div>
          </div>
          <div className="hero-house-card hero-card-side">
            <img
              src="https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=400&q=80"
              alt="Bright home with a spacious terrace"
              className="hero-house-img"
              width="400"
              height="280"
              loading="lazy"
            />
            <div className="hero-card-info">
              <div className="hero-card-price">&#8358;700,000<small> / year</small></div>
              <div className="hero-card-loc"><GrLocation aria-hidden="true" /> Garki, Abuja</div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      {/* <section className="stats-section">
        <div className="stats-inner">
          <StatCounter value="500+" label="Verified Agents" />
          <div className="stats-divider" aria-hidden="true" />
          <StatCounter value="2000+" label="Active Seekers" />
          <div className="stats-divider" aria-hidden="true" />
          <StatCounter value="1200+" label="Properties Listed" />
          <div className="stats-divider" aria-hidden="true" />
          <StatCounter value="100+" label="Deals Closed" />
        </div>
      </section> */}

      <CtaBanner 
        title='Have a property to rent?'
        subtitle='Showcase your property to renters actively searching for apartments, homes, and other rental spaces on VenloRent.'
        buttons = {[
          {
            href: "/register", name:"Join as an agent", style: "white"
          }
        ]}
      />

      {/* How it works */}
      <section className="how-section" id="how">
        <div className="section-header">
          <span className="section-eyebrow">Simple Process</span>
          <h2 className="section-title">How VenloRent Works</h2>
          <p className="section-sub">From search to keys, all on one platform</p>
        </div>

        <div className="how-steps">
          {[
            {
              step: '01',
              icon: <TbHomeSearch />,
              title: 'Browse Listings',
              desc: 'Explore thousands of verified properties filtered by location, price, and type.',
            },
            {
              step: '02',
              icon: <RiVerifiedBadgeFill />,
              title: 'Connect with Agents',
              desc: 'Message KYC-verified agents directly. No middlemen, no guessing.',
            },
            {
              step: '03',
              icon: <HiOutlineShieldCheck />,
              title: 'Place an Order',
              desc: 'Reserve a property for 3 days while you inspect. Secure and transparent.',
            },
            {
              step: '04',
              icon: <LuBuilding2 />,
              title: 'Move In',
              desc: 'Complete payment safely through the platform and get your new home.',
            },
          ].map(({ step, icon, title, desc }) => (
            <div className="how-step" key={step}>
              <div className="how-step-num">{step}</div>
              <div className="how-step-icon">{icon}</div>
              <h3 className="how-step-title">{title}</h3>
              <p className="how-step-desc">{desc}</p>
            </div>
          ))}
        </div>
      </section>
      
      {/* Why VenloRent */}
      <section className="why-section" id="why-venlorent">

        {/* Block 1: Why VenloRent, content left, visual right */}
        <div className="why-block">
          <div className="why-content">
            <span className="section-eyebrow">Why VenloRent?</span>
            <h2 className="section-title-left">A Better Way to Find Property</h2>
            <p className="why-text">
              Finding a home in Nigeria shouldn't involve uncertainty, hidden fees, or fake listings.
              VenloRent is designed to simplify the entire process by bringing verified agents,
              transparent listings, secure communication, and structured transactions together
              in one trusted marketplace.
            </p>
          </div>
          <div className="why-visual">
            <div className="why-visual-card">
              {/* <HiOutlineShieldCheck className="why-visual-icon" />
              <div className="why-visual-stat">
                <span className="why-stat-number">500+</span>
                <span className="why-stat-label">Verified Agents</span>
              </div> */}
              <img src={coupleImage} alt="Couple celebrating new home" className="why-visual-img" />
            </div>
          </div>
        </div>

        {/* Block 2: Trust Starts Here — visual left, content right */}
        <div className="why-block">
          <div className="why-visual">
            <div className="why-visual-card">
              <img src={coupleImage2} alt="Couple celebrating new home" className="why-visual-img" />
            </div>
          </div>
          <div className="why-content">
            <span className="section-eyebrow">Trust Starts Here</span>
            <h2 className="section-title-left">Every Verified Agent is Accountable</h2>
            <p className="why-text">
              Too many people lose money or waste valuable time because they cannot verify who they are dealing with.
              <br/><br/>
              VenloRent was created to make every interaction more transparent by giving users access to verified professionals, clear information, and structured communication throughout the property journey.
            </p>
          </div>
        </div>

        {/* Block 3: Built for Everyone — side-by-side audience cards */}
        <div className="why-audience">
          <div className="why-audience-header">
            <span className="section-eyebrow">Built for Everyone</span>
            <h2 className="section-title">Whether You're Looking or Listing</h2>
          </div>
          <div className="audience-grid">
            <div className="audience-card">
              <div className="audience-icon"><TbHomeSearch /></div>
              <h3 className="audience-title">For Property Seekers</h3>
              <p className="audience-desc">
                Find apartments, houses, duplexes, and commercial properties that match your needs.
                Save listings, make your orders, schedule inspections, and complete
                transactions seamlessly from one place.
              </p>
            </div>
            <div className="audience-card">
              <div className="audience-icon"><LuBuilding2 /></div>
              <h3 className="audience-title">For Agents</h3>
              <p className="audience-desc">
                Reach serious clients, manage your listings, receive inquiries directly, build
                credibility through verification, and grow your network whether you are a professional 
                agent or you are just starting out.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Listings */}
      <section className="listings-section" id="listings">
        <div className="section-header">
          <span className="section-eyebrow">Featured Properties</span>
          <h2 className="section-title">Explore Available Homes</h2>
          <p className="section-sub">Hand-picked listings from verified agents across Nigeria</p>
        </div>

        {/* Filter Tabs */}
        <div className="listing-tabs">
          {['all', 'rent', 'buy', 'shortlet'].map(tab => (
            <button
              key={tab}
              className={`listing-tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'all' ? 'All' : tab === 'rent' ? 'For Rent' : tab === 'buy' ? 'For Sale' : 'Shortlet'}
            </button>
          ))}
        </div>

        {/* Cards Grid */}
        <div className="listings-grid">
          {filtered.map(property => (
            <FeaturedCard key={property.id} property={property} onGate={openGate} />
          ))}
        </div>

        {/* View More CTA */}
        <div className="listings-cta">
          <p className="listings-cta-text">Sign up to see all listings and contact agents</p>
          <button className="btn btn-primary" onClick={openGate}>
            View All Properties <FiArrowRight />
          </button>
        </div>
      </section>

      <FeaturesSection
        id="features"
        eyebrow="Why choose VenloRent"
        title="Less guesswork. More home."
        features={[
          {
            icon: <HiOutlineShieldCheck />,
            title: 'Verified identities',
            desc: 'Know which agents have completed identity checks.',
          },
          {
            icon: <RiVerifiedBadgeFill />,
            title: 'Clear pricing',
            desc: 'See the property price and commission upfront.',
          },
          {
            icon: <TbHomeSearch />,
            title: 'Your brief. Your match.',
            desc: 'Tell agents what home looks like to you.',
          },
          {
            icon: <LuBuilding2 />,
            title: 'Stay in the loop',
            desc: 'Conversations and order updates, together.',
          },
        ]}
        action={
          <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary">
            {user ? 'Go to your dashboard' : 'Get Started Free'}
            <FiArrowRight aria-hidden="true" />
          </Link>
        }
      />

      {/* CTA Banner */}
      <CtaBanner />

      {/* Footer */}
      <PrelimFooter />

      {/* Auth Gate Modal */}
      {showAuthGate && <AuthGateModal onClose={closeGate} user={user} />}
    </div>
  )
}

export default LandingPage
