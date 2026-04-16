import React, { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import '../styles/profile.css'
import winner from '../assets/winner.jpg'
import { useNavigate } from 'react-router-dom';
import { GrScorecard } from "react-icons/gr";
import { RiNumbersFill } from "react-icons/ri";


// Default avatar image as fallback
const DEFAULT_AVATAR = winner;

// Helper function to safely get user data regardless of case
const getUserField = (user, fieldNames, defaultValue = '') => {
  if (!user) return defaultValue;

  for (const fieldName of fieldNames) {
    if (user[fieldName] !== undefined && user[fieldName] !== null) {
      return user[fieldName];
    }
  }
  return defaultValue;
};

// Improved function to properly format image URL
const formatImageUrl = (photo) => {
  if (!photo) return null;

  // If it's already a complete data URL, return as is
  if (photo.startsWith('data:image')) {
    return photo;
  }

  // If it's a URL (http/https), return as is
  if (photo.startsWith('http://') || photo.startsWith('https://')) {
    return photo;
  }

  // Handle base64 strings without prefix
  // Check if it's a valid base64 string
  const base64Regex = /^[A-Za-z0-9+/=]+$/;
  if (base64Regex.test(photo)) {
    // Detect image type from the beginning of the string
    if (photo.startsWith('/9j/')) {
      return `data:image/jpeg;base64,${photo}`;
    }
    if (photo.startsWith('iVBOR')) {
      return `data:image/png;base64,${photo}`;
    }
    if (photo.startsWith('R0lGOD')) {
      return `data:image/gif;base64,${photo}`;
    }
    // Default to jpeg if can't detect
    return `data:image/jpeg;base64,${photo}`;
  }

  // If it's a relative path from API
  if (photo.startsWith('/')) {
    return `https://dailyapi.indiastatquiz.com${photo}`;
  }

  return photo;
};

const Profile = ({
  user,
  onLogout,
  onEditProfile,
  onChangePassword,
  onViewReport,
  onProfileUpdate,
  variant = 'default',
  isLoading = false,
  showQuickStats = false
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageKey, setImageKey] = useState(Date.now()); // Add key for forcing image reload
  const [localUser, setLocalUser] = useState(user);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);

  // Update local user when prop changes and reset all image states
  useEffect(() => {
    setLocalUser(user);
    // Reset all image states when user changes
    setImageError(false);
    setImageLoaded(false);
    setImageKey(Date.now()); // Force image reload with new key
  }, [user]);

  // Extract user data with consistent access
  const userId = getUserField(localUser, ['id', 'Id', 'userId', 'UserId'], '');
  const userName = getUserField(localUser, ['name', 'Name', 'fullName', 'FullName'], 'Guest User');
  const userEmail = getUserField(localUser, ['email', 'Email'], 'No email provided');
  const userMobile = getUserField(localUser, ['mobile', 'Mobile', 'phone', 'Phone'], '');
  const userAvatar = getUserField(localUser, ['photo', 'avatar', 'profilePic', 'Photo'], '');


  // Format avatar URL properly
  const getFormattedAvatar = () => {
    if (!userAvatar) {
      // console.log('No avatar, using default');
      return DEFAULT_AVATAR;
    }

    const formatted = formatImageUrl(userAvatar);
    return formatted || DEFAULT_AVATAR;
  };

  const avatarSrc = getFormattedAvatar();

  const navigate = useNavigate();

  const handleViewScoreCard = () => {
    navigate('/scoreBoard')
  }

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle escape key
  useEffect(() => {
    const handleEscapeKey = (event) => {
      if (event.key === 'Escape' && isDropdownOpen) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscapeKey);
    return () => document.removeEventListener('keydown', handleEscapeKey);
  }, [isDropdownOpen]);

  const toggleDropdown = (e) => {
    e.stopPropagation();
    if (!isLoading) {
      setIsDropdownOpen(!isDropdownOpen);
    }
  };

  const handleEditProfile = (e) => {
    e.stopPropagation();
    if (onEditProfile) {
      onEditProfile();
    }
    setIsDropdownOpen(false);
  };

  const handleChangePassword = (e) => {
    e.stopPropagation();
    if (onChangePassword) {
      onChangePassword();
    }
    setIsDropdownOpen(false);
  };

  const handleViewReport = (e) => {
    e.stopPropagation();
    if (onViewReport) {
      onViewReport();
    }
    setIsDropdownOpen(false);
  };

  const handleLogout = (e) => {
    e.stopPropagation();
    if (onLogout) {
      onLogout();
    }
    setIsDropdownOpen(false);
  };

  const getUserInitials = () => {
    if (userName && userName !== 'Guest User') {
      return userName
        .split(' ')
        .map(word => word[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    }
    return 'GU';
  };

  const handleImageError = (e) => {
    console.error('Image failed to load:', avatarSrc);
    setImageError(true);
    setImageLoaded(false);
    e.target.src = DEFAULT_AVATAR;
  };

  const handleImageLoad = () => {
    // console.log('Image loaded successfully');
    setImageLoaded(true);
    setImageError(false);
  };

  const calculateProfileCompletion = () => {
    const fields = [
      userName !== 'Guest User',
      userEmail !== 'No email provided',
      userMobile !== '',
      !!userAvatar
    ];

    const filledFields = fields.filter(Boolean).length;
    return Math.round((filledFields / fields.length) * 100);
  };

  const profileCompletion = calculateProfileCompletion();

  // Compact variant
  if (variant === 'compact') {
    return (
      <div className="profile-compact">
        <button
          className="profile-compact-trigger"
          onClick={toggleDropdown}
          ref={triggerRef}
        >
          <div className="profile-avatar-wrapper">
            {imageError ? (
              <div className="profile-avatar-initials">
                {getUserInitials()}
              </div>
            ) : (
              <img
                key={imageKey} // Add key to force re-render
                src={avatarSrc}
                alt={userName}
                className="profile-avatar"
                onError={handleImageError}
                onLoad={handleImageLoad}
              />
            )}
            <span className={`profile-status ${userId ? 'profile-active' : ''}`}></span>
          </div>

          <div className="profile-info">
            <h4 className="profile-name">{userName}</h4>
            <p className="profile-email">{userEmail}</p>
          </div>

          <i className={`profile-chevron fa ${isDropdownOpen ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
        </button>

        {isDropdownOpen && (
          <div className="profile-dropdown" ref={dropdownRef}>
            <div className="profile-dropdown-content">
              <div className="profile-dropdown-header">
                <div className="profile-dropdown-avatar">
                  {imageError ? (
                    <div className="profile-avatar-initials-small">{getUserInitials()}</div>
                  ) : (
                    <img
                      key={`dropdown-${imageKey}`}
                      src={avatarSrc}
                      alt={userName}
                      onError={handleImageError}
                      onLoad={handleImageLoad}
                    />
                  )}
                </div>
                <div className="profile-dropdown-info">
                  <p className="profile-welcome">
                    Welcome, <strong>{userName}</strong>
                  </p>
                  <p className="profile-email-small">{userEmail}</p>
                  {userMobile && <p className="profile-mobile">{userMobile}</p>}
                </div>
              </div>

              <div className="profile-dropdown-menu">
                <button className="profile-dropdown-item" onClick={handleViewReport}>
                  <i className="fa fa-chart-bar"><GrScorecard />
                  </i>
                  <span>View Report</span>
                </button>

                <button className="profile-dropdown-item" onClick={handleViewScoreCard}>
                  <i className="fa fa-chart-bar"> <RiNumbersFill />
                  </i>
                  <span>View Score Card</span>
                </button>

                <button className="profile-dropdown-item" onClick={handleEditProfile}>
                  <i className="fa fa-edit"></i>
                  <span>Edit Profile</span>
                </button>

                <button className="profile-dropdown-item" onClick={handleChangePassword}>
                  <i className="fa fa-lock"></i>
                  <span>Change Password</span>
                </button>

                <div className="profile-divider"></div>

                <button className="profile-dropdown-item profile-logout" onClick={handleLogout}>
                  <i className="fa fa-sign-out"></i>
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Sidebar variant
  if (variant === 'sidebar') {
    return (
      <div className="profile-sidebar">
        <div className="profile-sidebar-header">
          <div className="profile-avatar-large">
            {imageError ? (
              <div className="profile-avatar-initials-large">
                {getUserInitials()}
              </div>
            ) : (
              <img
                key={imageKey}
                src={avatarSrc}
                alt={userName}
                onError={handleImageError}
                onLoad={handleImageLoad}
              />
            )}
            <div className={`profile-online-status ${userId ? 'profile-active' : ''}`}></div>
          </div>

          <h3 className="profile-display-name">{userName}</h3>
          <p className="profile-display-email">{userEmail}</p>

          {userMobile && (
            <p className="profile-display-mobile">
              <i className="fa fa-phone"></i> {userMobile}
            </p>
          )}

          {showQuickStats && (
            <div className="profile-completion">
              <div className="profile-completion-header">
                <span>Profile Completion</span>
                <span className="profile-completion-percentage">{profileCompletion}%</span>
              </div>
              <div className="profile-completion-bar">
                <div
                  className="profile-completion-progress"
                  style={{ width: `${profileCompletion}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        <div className="profile-sidebar-actions">
          <button className="profile-sidebar-btn" onClick={handleViewReport}>
            <i className="fa fa-chart-bar"></i>
            View Report
          </button>
          <button className="profile-sidebar-btn" onClick={handleViewScoreCard}>
            <i className="fa fa-chart-bar"></i>
            View Score Card
          </button>
          <button className="profile-sidebar-btn" onClick={handleEditProfile}>
            <i className="fa fa-edit"></i>
            Edit Profile
          </button>
          <button className="profile-sidebar-btn" onClick={handleChangePassword}>
            <i className="fa fa-lock"></i>
            Change Password
          </button>
          <button className="profile-sidebar-btn profile-logout" onClick={handleLogout}>
            <i className="fa fa-sign-out"></i>
            Logout
          </button>
        </div>
      </div>
    );
  }

  // Default variant
  return (
    <div className="profile-container">
      <button
        className="profile-trigger"
        onClick={toggleDropdown}
        ref={triggerRef}
        disabled={isLoading}
      >
        {imageError ? (
          <span className="profile-initials">{getUserInitials()}</span>
        ) : (
          <img
            key={imageKey}
            src={avatarSrc}
            alt=""
            className="profile-avatar-small"
            onError={handleImageError}
            onLoad={handleImageLoad}
          />
        )}
        <span className="profile-text">{userName}</span>
        <i className={`profile-chevron fa ${isDropdownOpen ? 'fa-chevron-up' : 'fa-chevron-down'}`}></i>
      </button>

      {isDropdownOpen && (
        <div className="profile-dropdown" ref={dropdownRef}>
          <div className="profile-dropdown-content">
            <div className="profile-dropdown-header">
              <div className="profile-dropdown-avatar">
                {imageError ? (
                  <div className="profile-avatar-initials-small">{getUserInitials()}</div>
                ) : (
                  <img
                    key={`dropdown-${imageKey}`}
                    src={avatarSrc}
                    alt={userName}
                    onError={handleImageError}
                    onLoad={handleImageLoad}
                  />
                )}
              </div>
              <div className="profile-dropdown-info">
                <p className="profile-welcome">
                  Welcome, <strong>{userName}</strong>
                </p>
                <p className="profile-email-small">{userEmail}</p>
                {userMobile && <p className="profile-mobile">{userMobile}</p>}
              </div>
            </div>

            <div className="profile-dropdown-menu">
              <button className="profile-dropdown-item" onClick={handleViewReport}>
                <i className="fa fa-chart-bar"><GrScorecard /></i>
                <span>View Report</span>
              </button>

              <button className="profile-dropdown-item" onClick={handleViewScoreCard}>
                <i className="fa fa-chart-bar"><RiNumbersFill />
                </i>
                <span>View Score Card</span>
              </button>

              <button className="profile-dropdown-item" onClick={handleEditProfile}>
                <i className="fa fa-edit"></i>
                <span>Edit Profile</span>
              </button>

              <button className="profile-dropdown-item" onClick={handleChangePassword}>
                <i className="fa fa-lock"></i>
                <span>Change Password</span>
              </button>

              <div className="profile-divider"></div>

              <button className="profile-dropdown-item profile-logout" onClick={handleLogout}>
                <i className="fa fa-sign-out"></i>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

Profile.propTypes = {
  user: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string,
    email: PropTypes.string,
    mobile: PropTypes.string,
    phone: PropTypes.string,
    photo: PropTypes.string,
    avatar: PropTypes.string,
    profilePic: PropTypes.string
  }),
  onLogout: PropTypes.func,
  onEditProfile: PropTypes.func,
  onChangePassword: PropTypes.func,
  onViewReport: PropTypes.func,
  onProfileUpdate: PropTypes.func,
  variant: PropTypes.oneOf(['default', 'compact', 'sidebar']),
  isLoading: PropTypes.bool,
  showQuickStats: PropTypes.bool
};

export default Profile;