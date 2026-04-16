import React, { useState, useEffect, useRef } from 'react';
import '../styles/LoginPopup.css';

const LoginPopup = ({ onClose, onLogin, onSwitchToRegister, onSwitchToForgotPassword }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Refs for focus management
  const usernameInputRef = useRef(null);
  const popupRef = useRef(null);

  // API base URL
  const API_BASE_URL = 'https://dailyapi.indiastatquiz.com/api/ApiServices/ApiAll';

  // Focus username input when popup opens
  useEffect(() => {
    if (usernameInputRef.current) {
      usernameInputRef.current.focus();
    }

    // Add click outside listener
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Function to fetch user profile after login to get photo
  const fetchUserProfile = async (userId, email, username) => {
    try {
      const profilePayload = {
        Data: [{
          apiname: "GetProfile",
          UserId: userId || email || username
        }]
      };

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(profilePayload)
      });

      if (response.ok) {
        const profileResult = await response.json();
        if (profileResult.Status === 'Success' && profileResult.Data && profileResult.Data[0]) {
          return profileResult.Data[0];
        }
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate inputs
    if (!formData.username.trim() || !formData.password.trim()) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    try {
      // Determine if username is email or regular username
      const isEmail = validateEmail(formData.username);
      
      // Prepare the API request data structure
      const apiRequestData = [{
        apiname: "CandidateLogin",
        ...(isEmail ? { Email: formData.username } : { Username: formData.username }),
        Password: formData.password
      }];

      // Call the API with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ Data: apiRequestData }),
        signal: controller.signal
      });
      // console.log('Login response:', response);

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      // console.log('Login result:', result);

      // Check API response status
      if (result.Status === 'Success') {
        const userData = result.Data && result.Data[0];
        
        if (!userData) {
          throw new Error('No user data received from server');
        }

        // console.log('Raw userData from login API:', userData);
        // console.log('Photo from login API:', userData.photo ? 'Present (length: ' + userData.photo.length + ')' : 'No photo');

        // Store auth data if provided
        if (result.Token) {
          localStorage.setItem('authToken', result.Token);
        }

        // Fetch complete user profile including photo
        const profileData = await fetchUserProfile(
          userData?.UserId || userData?.Id,
          userData?.Email,
          formData.username
        );

        // console.log('Profile data from GetProfile API:', profileData);
        // console.log('Photo from profile API:', profileData?.photo ? 'Present (length: ' + profileData.photo.length + ')' : 'No photo');

        // Get the photo data - prioritize direct photo field from login API
        // The API returns "photo" (lowercase) field
        let photoData = '';
        
        // First check login API response (it has "photo" field)
        if (userData?.photo) {
          photoData = userData.photo;
          // console.log('Using photo from login API');
        } 
        // Then check profile data
        else if (profileData?.photo) {
          photoData = profileData.photo;
          // console.log('Using photo from profile API');
        }
        // Then check other variations
        else if (userData?.Photo) {
          photoData = userData.Photo;
        } else if (profileData?.Photo) {
          photoData = profileData.Photo;
        }

        // console.log('Final photo data length:', photoData ? photoData.length : 0);

        // Construct user object with all available data - CRITICAL: Use "photo" field name (lowercase)
        const user = {
          id: userData?.UserId || userData?.Id || profileData?.UserId || profileData?.Id || '',
          name: userData?.Name || profileData?.Name || (isEmail ? formData.username.split('@')[0] : formData.username),
          email: userData?.Email || profileData?.Email || (isEmail ? formData.username : ''),
          mobile: userData?.Mobile || profileData?.Mobile || '',
          role: userData?.Role || profileData?.Role || 'user',
          // IMPORTANT: Use "photo" field name (lowercase) to match API response
          photo: photoData,
          // Also include alternate field names for backward compatibility
          avatar: photoData,
          profilePic: photoData
        };

        // console.log('Complete user object being sent to onLogin:', {
        //   ...user,
        //   photo: user.photo ? 'Photo present (length: ' + user.photo.length + ')' : 'No photo'
        // });

        // Call the onLogin callback with complete user data
        onLogin(user);

        onClose();
      } else {
        // Handle API error
        const errorMessage = result.Message || 'Login failed';
        if (errorMessage.toLowerCase().includes('password')) {
          setError('Incorrect password. Please try again.');
        } else if (errorMessage.toLowerCase().includes('not found')) {
          setError('Account not found. Please check your username or sign up.');
        } else {
          setError(errorMessage);
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      
      if (err.name === 'AbortError') {
        setError('Request timed out. Please try again.');
      } else if (err.message.includes('Failed to fetch')) {
        setError('Unable to connect to server. Please check your connection.');
      } else {
        setError('An error occurred during login. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (error) setError('');
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <>
      <div className="overlay active" onClick={onClose}></div>
      <div className="popup login-popup" ref={popupRef}>
        <button 
          className="close-btn" 
          onClick={onClose}
          aria-label="Close"
        >
          ×
        </button>

        <div className="popup-header">
          <h2>Welcome Back!</h2>
        </div>

        {error && (
          <div className="error-message" role="alert">
            <i className="fa fa-exclamation-circle"></i>
            <span>{error}</span>
            <button 
              className="error-close" 
              onClick={() => setError('')}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="username">
              <i className="fa fa-user"></i>
              Username or Email
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Enter your username or email"
              required
              disabled={loading}
              ref={usernameInputRef}
              autoComplete="username"
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">
              <i className="fa fa-lock"></i>
              Password
            </label>
            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                required
                disabled={loading}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={togglePasswordVisibility}
                disabled={loading}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <i className={`fa ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>

          <div className="form-options">
            <label className="checkbox">
              <input type="checkbox" disabled={loading} />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              className="forgot-link"
              onClick={onSwitchToForgotPassword}
              disabled={loading}
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            className="btn-login"
            disabled={loading || !formData.username || !formData.password}
          >
            {loading ? (
              <>
                <i className="fa fa-spinner fa-spin"></i>
                Logging in...
              </>
            ) : (
              <>
                <i className="fa fa-sign-in"></i>
                Login
              </>
            )}
          </button>

          <div className="divider">
            <span>or</span>
          </div>

          <div className="switch-link">
            New User?
            <button
              type="button"
              onClick={onSwitchToRegister}
              disabled={loading}
              className="switch-btn"
            >
              Create an account
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default LoginPopup;