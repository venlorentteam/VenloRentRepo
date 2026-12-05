import React, { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
//import { BsGearWide } from "react-icons/bs"
import { RiMessageLine, RiUserFollowLine, RiUserUnfollowLine } from "react-icons/ri"
import { FaRegBell } from "react-icons/fa"
import * as Components from "../exports"
import { useAuth } from "../context/AuthProvider"
import { timeAgo } from "../components/Time"
import defaultAvatar from "../assets/img/avatar.png"
import axios from "axios"
import { API_BASE } from "../config/api"
import { FiHome, FiMapPin, FiEdit2, FiCalendar, FiArrowUpRight } from "react-icons/fi"
import { AgentBadge, PremiumBadge } from "../components/Badges"
import { isVideoMedia, getVideoPosterUrl } from "../utils/propertyMedia"
import "./Profile.css"
import "./ProfileLayout.css"

const mapPropertyToListing = (property) => ({
  id: property._id,
  slug: property.publicSlug || property._id,
  title: property.title || "Property listing",
  image: (property.media || [])
    .map((media) => {
      const item = typeof media === "string" ? { url: media } : media
      return isVideoMedia(item) ? getVideoPosterUrl(item) : item?.url
    })
    .filter(Boolean),
  price: `NGN ${Number(property.amount || 0).toLocaleString("en-NG")}`,
  location: [property.location?.town, property.location?.state].filter(Boolean).join(", "),
  category: property.property_type
    ? property.property_type.charAt(0).toUpperCase() + property.property_type.slice(1)
    : "",
})

const Profile = () => {
  const { user } = useAuth()
  const navigate = useNavigate();
  const { userId } = useParams(); // Get userId from URL if viewing another user
  const [isOwnProfile, setIsOwnProfile] = useState(true)
  const [isFollowing, setIsFollowing] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState("listings")
  const [profileData, setProfileData] = useState(null)
  const [listings, setListings] = useState([])
  const [followersCount, setFollowersCount] = useState(0)
  const [followingCount, setFollowingCount] = useState(0)
  const [followPending, setFollowPending] = useState(false)
  const [followError, setFollowError] = useState("")

  // Fetch profile data
  useEffect(() => {
    const loadProfile = async () => {
      setIsLoading(true)
      try {
        const viewingOwn = !userId || userId === "me" || userId === String(user?._id || user?.id)
        setIsOwnProfile(viewingOwn)

        let profileUser = null
        if (viewingOwn) {
          const token = localStorage.getItem("token")
          if (token) {
            const res = await axios.get(`${API_BASE}/profile`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            profileUser = res.data.user || null
            setProfileData(profileUser)
            setFollowersCount(res.data.followersCount || 0)
            setFollowingCount(res.data.followingCount || 0)
          } else {
            profileUser = user || null
            setProfileData(profileUser)
            setFollowersCount(0)
            setFollowingCount(0)
          }
        } else {
          const token = localStorage.getItem("token")
          const headers = token ? { Authorization: `Bearer ${token}` } : {}
          const res = await axios.get(`${API_BASE}/users/${userId}`, { headers })
          profileUser = res.data.user || null
          setProfileData(profileUser)
          setFollowersCount(res.data.followersCount || 0)
          setFollowingCount(res.data.followingCount || 0)
          setIsFollowing(!!res.data.isFollowing)
        }

        const profileOwnerId = viewingOwn
          ? (profileUser?._id || profileUser?.id || user?._id || user?.id)
          : (profileUser?._id || profileUser?.id || userId)

        if (profileOwnerId) {
          try {
            const token = localStorage.getItem("token")
            const headers = token ? { Authorization: `Bearer ${token}` } : {}
            const res = await axios.get(`${API_BASE}/properties`, { headers })
            const ownedListings = (res.data.items || [])
              .filter((property) => String(property.owner?._id || property.owner || "") === String(profileOwnerId))
              .map(mapPropertyToListing)

            setListings(ownedListings)
          } catch (listingErr) {
            console.error("Failed to load profile listings:", listingErr)
            setListings([])
          }
        } else {
          setListings([])
        }
      } catch (err) {
        setProfileData(null)
        setListings([])
      } finally {
        setIsLoading(false)
      }
    }
    loadProfile()
  }, [userId, user])

  const handleFollow = () => {
    if (!userId || followPending) return
    const token = localStorage.getItem("token")
    if (!token) {
      navigate("/login")
      return
    }
    setFollowPending(true)
    setFollowError("")
    const next = !isFollowing
    setIsFollowing(next)
    axios
      .post(
        `${API_BASE}/users/${userId}/follow`,
        { followed: next },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((res) => {
        setIsFollowing(!!res.data.isFollowing)
        setFollowersCount(res.data.followersCount || 0)
        setFollowingCount(res.data.followingCount || 0)
      })
      .catch(() => {
        setIsFollowing(!next)
        setFollowError("Unable to update follow status. Please try again.")
      })
      .finally(() => setFollowPending(false))
  }

  
  // Direct profile messaging remains disabled; the header still opens the inbox.

  const handleEditProfile = () => {
    navigate("/account/profile");
  };

  const handleUpgrade = () => {
    navigate("/account/subscription");
  };
   const handleListClick = (listingId) => {
    navigate(`/listing/${listingId}`)
   }

  if (isLoading) {
    return (
      <Components.PageSetup>
        <Components.Header
          backIcon={!isOwnProfile}
          pageTitle={<h2>Profile</h2>}
          icons={[
            { link: "/notifications", element: <FaRegBell /> }
          ]}
        />
        <div className="main-content profile-page">
          <div className="content">
            <div className="profile-loading">
              <div className="skeleton skeleton-profile-header"></div>
              <div className="skeleton skeleton-stats"></div>
            </div>
          </div>
        </div>
      </Components.PageSetup>
    )
  }

  if (!profileData) {
    return (
      <Components.PageSetup>
        <Components.Header
          backIcon={true}
          pageTitle={<h2>Profile</h2>}
        />
        <div className="main-content profile-page">
          <div className="content">
            <div className="profile-error">
              <h3>Profile not found</h3>
              <p>This user doesn't exist or has been removed.</p>
              <Components.ClickButton
                text="Go Back"
                onClick={() => navigate(-1)}
                variant="primary"
              />
            </div>
          </div>
        </div>
      </Components.PageSetup>
    )
  }

  return (
    <Components.PageSetup>
      <Components.Header
        backIcon={!isOwnProfile}
        pageTitle={<h2>{isOwnProfile ? "My Profile" : profileData.fullName}</h2>}
        icons={
          isOwnProfile ? [
            { link: "/inbox", element: <RiMessageLine /> },
            { link: "/notifications", element: <FaRegBell /> }
          ] : [
            { link: "/notifications", element: <FaRegBell /> }
          ]
        }
        //menuIcon={isOwnProfile ? { element: <BsGearWide />, link: "/account" } : null}
      />
      
      <div className="main-content profile-page">
        <div className="content">
          {/* Profile Header Card */}
          {/* The former AccountInfoCard layout is retained below for reference.
          <Components.AccountInfoCard
            username={profileData.username ? `@${profileData.username}` : ""}
            fullName={profileData.fullName}
            //occupation={profileData.occupation}
            followers={followersCount}
            email={profileData.email}
            plan={profileData.plan}
            avatar={profileData.avatar || defaultAvatar}
            verified={profileData.kycStatus === "verified"}
            bio={profileData.bio}
            yearJoined={timeAgo(profileData.createdAt)}
            isOwner={isOwnProfile}
            isFollowing={isFollowing}
            onEditProfile={handleEditProfile}
            onUpgrade={handleUpgrade}
            onFollow={handleFollow}
            onMessage={handleMessage}
          />
          */}
          <section className="profile-identity" aria-label="Profile details">
            <div className="profile-cover" aria-hidden="true"><FiHome /></div>
            <div className="profile-identity-body">
              <div className="profile-identity-top">
                <img className="profile-avatar" src={profileData.avatar || defaultAvatar} alt={profileData.fullName || 'Profile'} />
                <div className="profile-actions">
                  <button type="button" className="profile-action-button" disabled={followPending}
                    onClick={isOwnProfile ? handleEditProfile : handleFollow}>
                    {isOwnProfile ? <FiEdit2 /> : isFollowing ? <RiUserUnfollowLine /> : <RiUserFollowLine />}
                    {isOwnProfile ? 'Edit profile' : isFollowing ? 'Following' : 'Follow'}
                  </button>
                </div>
              </div>
              <div className="profile-name-line">
                <h1>{profileData.fullName || profileData.username || 'Member'}</h1>
                {profileData.kycStatus === 'verified' && <AgentBadge />}
                {['pro', 'premium'].includes(profileData.plan) && <PremiumBadge />}
              </div>
              {profileData.username && <p className="profile-handle">@{profileData.username}</p>}
              <p className="profile-bio">{profileData.bio || (isOwnProfile ? 'Tell people a little about yourself. Add a bio to make your profile your own.' : 'Part of the VenloRent community.')}</p>
              <div className="profile-meta">
                <span><FiCalendar /> Joined {profileData.createdAt ? new Date(profileData.createdAt).toLocaleDateString('en-NG', { month: 'long', year: 'numeric' }) : 'VenloRent'}</span>
                {profileData.kycStatus === 'verified' && <span className="profile-verification">Verified agent</span>}
              </div>
              {followError && <p role="alert">{followError}</p>}
            </div>
          </section>

          {/* Stats */}
          <Components.ListStats
            listings={listings}
            followers={followersCount}
            following={followingCount}
            joinedAt={profileData?.createdAt}
          />

          {/* Tabs Navigation */}
          <div className="profile-tabs">
            <button
              className={`profile-tab ${activeTab === "listings" ? "active" : ""}`}
              onClick={() => setActiveTab("listings")}
            >
              Listings ({listings.length})
            </button>
            <button
              className={`profile-tab ${activeTab === "reviews" ? "active" : ""}`}
              onClick={() => setActiveTab("reviews")}
            >
              Reviews
            </button>
            <button
              className={`profile-tab ${activeTab === "about" ? "active" : ""}`}
              onClick={() => setActiveTab("about")}
            >
              About
            </button>
          </div>

          {/* Tab Content */}
          <div className="profile-tab-content">
            {activeTab === "listings" && (
              <div className="profile-listings">
                {listings.length > 0 ? (
                  <div className="listings-grid">
                    {listings.map((listing) => (
                      <button type="button" key={listing.id} className="listing-grid-item" onClick={() => handleListClick(listing.slug)}>
                        <div className="profile-listing-media">
                          {listing.image[0] ? <img src={listing.image[0]} alt={listing.title} loading="lazy" />
                            : <div className="profile-media-placeholder"><FiHome aria-hidden="true" /><span>Property preview</span></div>}
                          {listing.category && <span className="listing-category">{listing.category}</span>}
                          <span className="profile-listing-open" aria-hidden="true"><FiArrowUpRight /></span>
                        </div>
                        <div className="listing-grid-info">
                          <h3>{listing.title}</h3>
                          <p className="listing-price">{listing.price}</p>
                          <p className="listing-location"><FiMapPin /> {listing.location || 'Location not provided'}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="profile-empty">
                    <FiHome aria-hidden="true" />
                    <h3>No listings yet</h3>
                    <p>{isOwnProfile ? "Your published properties will appear here." : "Check back for properties from this member."}</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="profile-reviews">
                <div className="profile-empty">
                  <h3>No reviews to show</h3>
                  <p>This member has no reviews displayed yet.</p>
                </div>
              </div>
            )}

            {activeTab === "about" && (
              <div className="profile-about">
                <div className="about-section">
                  <h4>About {profileData.fullName}</h4>
                  <p>{profileData.bio || "No bio available."}</p>
                  <p>Joined {timeAgo(profileData.createdAt)}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="sidebar">
          {!isOwnProfile && (
            <aside className="profile-community-note">
              <FiHome aria-hidden="true" />
              <h3>A place to connect</h3>
              <p>Explore this member's properties and follow their profile.</p>
              <span>{profileData.kycStatus === 'verified' ? 'Identity verified by VenloRent' : 'VenloRent community member'}</span>
            </aside>
          )}

          {isOwnProfile && (
            <Components.UpgradeWidget
              title="Upgrade Your Plan"
              text="Get more features and visibility with a premium plan!"
              onClick={handleUpgrade}
            />
          )}
        </div>
      </div>
    </Components.PageSetup>
  );
};

export default Profile;
