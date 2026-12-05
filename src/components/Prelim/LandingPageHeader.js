import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router-dom'
import { IoCloseOutline, IoArrowForward } from 'react-icons/io5'
import { useAuth } from '../../context/AuthProvider'
import logo from '../../assets/img/venlorent-light.png'
import './LandingPageHeader.css'

const LandingPageHeader = ({
    navigation = [
        { name: 'Features', href: '/#features' },
        { name: 'Listings', href: '/#listings' },
        { name: 'How It Works', href: '/#how' },
    ],
    btns = [
        { name: 'Log In', href: '/login', type: 'ghost' },
        { name: 'Get Started', href: '/register', type: 'primary' },
    ],
}) => {
    const { user } = useAuth()
    const [menuOpen, setMenuOpen] = useState(false)
    const menuButton = useRef(null)
    const menuDialog = useRef(null)
    const location = useLocation()

    const actions = (btns || []).map(button => (
        user && button.href === '/login'
            ? { name: 'Dashboard', href: '/dashboard', type: 'primary' }
            : button
    ))

    useEffect(() => {
        setMenuOpen(false)
    }, [location])

    useEffect(() => {
        if (!location.hash) return undefined

        const frame = requestAnimationFrame(() => {
            document.getElementById(location.hash.slice(1))?.scrollIntoView({
                block: 'start',
            })
        })

        return () => cancelAnimationFrame(frame)
    }, [location.pathname, location.hash])

    useEffect(() => {
        if (!menuOpen) return undefined

        const dialog = menuDialog.current
        const previousOverflow = document.body.style.overflow
        const desktop = window.matchMedia('(min-width: 769px)')
        const closeOnDesktop = event => {
            if (event.matches) setMenuOpen(false)
        }

        // The native modal traps focus and makes the page behind it inert.
        dialog.showModal()
        document.body.style.overflow = 'hidden'
        desktop.addEventListener('change', closeOnDesktop)

        return () => {
            desktop.removeEventListener('change', closeOnDesktop)
            document.body.style.overflow = previousOverflow
            dialog.close()
        }
    }, [menuOpen])

    const closeMenu = () => setMenuOpen(false)

    const handleBackdropClick = event => {
        if (event.target !== event.currentTarget) return

        const bounds = event.currentTarget.getBoundingClientRect()
        const outsidePanel = event.clientX < bounds.left
            || event.clientX > bounds.right
            || event.clientY < bounds.top
            || event.clientY > bounds.bottom

        if (outsidePanel) closeMenu()
    }

    return (
        <>
            <nav className="landing-nav" aria-label="Main navigation">
                <div className="landing-nav-inner">
                    <Link to="/">
                        <img src={logo} alt="VenloRent" className="landing-nav-logo" />
                    </Link>

                    <div className="landing-nav-links">
                        {(navigation || []).map(item => (
                            <Link key={item.name} to={item.href} className="landing-nav-link">
                                {item.name}
                            </Link>
                        ))}
                    </div>

                    <div className="landing-nav-ctas">
                        {actions.map(button => (
                            <Link
                                key={button.name}
                                to={button.href}
                                className={`btn btn-${button.type || 'primary'}`}
                            >
                                {button.name}
                            </Link>
                        ))}
                    </div>

                    <button
                        ref={menuButton}
                        type="button"
                        className="landing-nav-hamburger"
                        onClick={() => setMenuOpen(true)}
                        aria-label="Open menu"
                        aria-expanded={menuOpen}
                        aria-controls="public-mobile-menu"
                        aria-haspopup="dialog"
                    >
                        <span />
                        <span />
                        <span />
                    </button>
                </div>
            </nav>

            {createPortal(
                <dialog
                    ref={menuDialog}
                    id="public-mobile-menu"
                    className="landing-mobile-menu"
                    aria-labelledby="public-mobile-menu-title"
                    onCancel={closeMenu}
                    onClick={handleBackdropClick}
                >
                    <div className="landing-mobile-menu-header">
                        <Link to="/" onClick={closeMenu} aria-label="VenloRent home">
                            <img src={logo} alt="" className="landing-nav-logo" />
                        </Link>
                        <h2 id="public-mobile-menu-title">Menu</h2>
                        <button
                            type="button"
                            className="landing-mobile-menu-close"
                            onClick={closeMenu}
                            aria-label="Close menu"
                            autoFocus
                        >
                            <IoCloseOutline aria-hidden="true" />
                        </button>
                    </div>

                    <nav className="landing-mobile-menu-links" aria-label="Mobile navigation">
                        {(navigation || []).map(item => (
                            <Link key={item.name} to={item.href} onClick={closeMenu}>
                                {item.name}
                                <IoArrowForward aria-hidden="true" />
                            </Link>
                        ))}
                    </nav>

                    <div className="landing-mobile-menu-actions">
                        {actions.map(button => (
                            <Link
                                key={button.name}
                                to={button.href}
                                onClick={closeMenu}
                                className={`landing-mobile-menu-action landing-mobile-menu-action-${button.type || 'primary'}`}
                            >
                                {button.name}
                            </Link>
                        ))}
                    </div>
                </dialog>,
                document.body
            )}
        </>
    )
}

export default LandingPageHeader
