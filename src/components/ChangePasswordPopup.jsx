import React, { useState, useEffect, useRef } from 'react';
import '../styles/ChangePasswordPopup.css';

const ChangePasswordPopup = ({ onClose, user, onChangePassword, isLoading: externalLoading }) => {
  const [formData, setFormData] = useState({
    CurrentPassword: '',
    NewPassword: '',
    ConfirmPassword: ''
  });
  
  const [errors, setErrors] = useState({});
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [apiSuccess, setApiSuccess] = useState('');
  
  const currentPasswordRef = useRef(null);
  const popupRef = useRef(null);

  const API_BASE_URL = 'https://dailyapi.indiastatquiz.com/api/ApiServices';

  // Consistent password validation rules with RegisterPopup
  const passwordValidations = {
    minLength: (pass) => pass.length >= 6,
    hasLowercase: (pass) => /[a-z]/.test(pass),
    hasUppercase: (pass) => /[A-Z]/.test(pass),
    hasNumber: (pass) => /[0-9]/.test(pass),
    hasSpecialChar: (pass) => /[$@#&!]/.test(pass)
  };

  const getPasswordStrength = (password) => {
    let strength = 0;
    if (passwordValidations.minLength(password)) strength += 20;
    if (passwordValidations.hasLowercase(password)) strength += 20;
    if (passwordValidations.hasUppercase(password)) strength += 20;
    if (passwordValidations.hasNumber(password)) strength += 20;
    if (passwordValidations.hasSpecialChar(password)) strength += 20;
    return strength;
  };

  const getPasswordStrengthInfo = (password) => {
    const strength = getPasswordStrength(password);
    
    if (strength <= 20) {
      return { text: 'Weak', class: 'weak', percentage: 20 };
    } else if (strength <= 40) {
      return { text: 'Fair', class: 'fair', percentage: 40 };
    } else if (strength <= 60) {
      return { text: 'Good', class: 'good', percentage: 60 };
    } else if (strength <= 80) {
      return { text: 'Strong', class: 'strong', percentage: 80 };
    } else {
      return { text: 'Very Strong', class: 'very-strong', percentage: 100 };
    }
  };

  const validatePassword = (password) => {
    if (!password) return 'Password is required';
    if (!passwordValidations.minLength(password)) return 'Password must be at least 6 characters';
    if (!passwordValidations.hasLowercase(password)) return 'Must contain at least one lowercase letter';
    if (!passwordValidations.hasUppercase(password)) return 'Must contain at least one uppercase letter';
    if (!passwordValidations.hasNumber(password)) return 'Must contain at least one number';
    if (!passwordValidations.hasSpecialChar(password)) return 'Must contain at least one special character ($@#&!)';
    return '';
  };

  useEffect(() => {
    if (currentPasswordRef.current) {
      currentPasswordRef.current.focus();
    }

    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target) && 
          !event.target.classList.contains('overlay') && !isLoading) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose, isLoading]);

  const getUserId = () => {
    return user?.id || user?.Id || user?.userId || user?.UserId || '';
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    
    if (errors[e.target.name]) {
      setErrors({
        ...errors,
        [e.target.name]: ''
      });
    }
    
    if (apiError) setApiError('');
  };

  const validateForm = () => {
    const newErrors = {};

    // Current Password validation
    if (!formData.CurrentPassword) {
      newErrors.CurrentPassword = 'Current password is required';
    }

    // New Password validation using consistent logic
    const passwordError = validatePassword(formData.NewPassword);
    if (passwordError) {
      newErrors.NewPassword = passwordError;
    }

    // Check if new password is same as current
    if (formData.NewPassword && formData.CurrentPassword && 
        formData.NewPassword === formData.CurrentPassword) {
      newErrors.NewPassword = 'New password must be different from current password';
    }

    // Confirm Password validation
    if (!formData.ConfirmPassword) {
      newErrors.ConfirmPassword = 'Please confirm your password';
    } else if (formData.NewPassword !== formData.ConfirmPassword) {
      newErrors.ConfirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const userId = getUserId();
    if (!userId) {
      setApiError('User ID not found. Please try logging in again.');
      return;
    }

    setIsLoading(true);
    setApiError('');
    setApiSuccess('');

    try {
      const payload = {
        Data: [{
          apiname: "ChangePassword",
          Id: userId,
          OldPassword: formData.CurrentPassword,
          Password: formData.NewPassword
        }]
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(`${API_BASE_URL}/ApiAll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.Status === 'Success' || result.status === 'Success' || result.Message === 'Password Change Successfully') {
        setApiSuccess(result.Message || 'Password changed successfully!');
        
        setFormData({
          CurrentPassword: '',
          NewPassword: '',
          ConfirmPassword: ''
        });

        if (onChangePassword) {
          onChangePassword(result);
        }

        setTimeout(() => {
          onClose();
        }, 2000);
        
      } else {
        setApiError(result.Message || result.message || 'Failed to change password');
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        setApiError('Request timed out. Please check your connection.');
      } else if (err.message.includes('Failed to fetch')) {
        setApiError('Unable to connect to server. Please try again.');
      } else {
        setApiError(err.message || 'An error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = (field) => {
    switch(field) {
      case 'current':
        setShowCurrentPassword(!showCurrentPassword);
        break;
      case 'new':
        setShowNewPassword(!showNewPassword);
        break;
      case 'confirm':
        setShowConfirmPassword(!showConfirmPassword);
        break;
      default:
        break;
    }
  };

  const isFormValid = () => {
    return formData.CurrentPassword && 
           formData.NewPassword && 
           formData.ConfirmPassword &&
           formData.NewPassword === formData.ConfirmPassword &&
           !validatePassword(formData.NewPassword) && // No validation errors
           formData.NewPassword !== formData.CurrentPassword;
  };

  const handleCancel = () => {
    if (!isLoading) {
      onClose();
    }
  };

  const strengthInfo = getPasswordStrengthInfo(formData.NewPassword);

  // Password requirements checklist
  const passwordRequirements = [
    { text: 'At least 6 characters', met: passwordValidations.minLength(formData.NewPassword) },
    { text: 'One lowercase letter', met: passwordValidations.hasLowercase(formData.NewPassword) },
    { text: 'One uppercase letter', met: passwordValidations.hasUppercase(formData.NewPassword) },
    { text: 'One number', met: passwordValidations.hasNumber(formData.NewPassword) },
    { text: 'One special character ($@#&!)', met: passwordValidations.hasSpecialChar(formData.NewPassword) }
  ];

  return (
    <>
      <div className="overlay active" onClick={handleCancel}></div>
      <div className="popup change-password-popup" ref={popupRef}>
        <button 
          className="close-btn" 
          onClick={handleCancel}
          disabled={isLoading}
          aria-label="Close"
        >
          ×
        </button>
        
        <div className="popup-header">
          <h2>Change Password</h2>
        </div>

        {apiSuccess && (
          <div className="success-message" role="alert">
            <i className="fa fa-check-circle"></i>
            <span>{apiSuccess}</span>
          </div>
        )}

        {apiError && (
          <div className="error-message" role="alert">
            <i className="fa fa-exclamation-circle"></i>
            <span>{apiError}</span>
            <button 
              className="error-close" 
              onClick={() => setApiError('')}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="change-password-form">
          {/* Current Password */}
          <div className="form-group">
            <label htmlFor="currentPassword">
              <i className="fa fa-shield"></i>
              Current Password <span className="required">*</span>
            </label>
            <div className="password-input-wrapper">
              <input
                type={showCurrentPassword ? "text" : "password"}
                id="currentPassword"
                name="CurrentPassword"
                value={formData.CurrentPassword}
                onChange={handleChange}
                placeholder="Enter your current password"
                className={errors.CurrentPassword ? 'error' : ''}
                disabled={isLoading || apiSuccess}
                ref={currentPasswordRef}
                autoComplete="current-password"
              />
              <button 
                type="button"
                className="toggle-password"
                onClick={() => togglePasswordVisibility('current')}
                disabled={isLoading}
                tabIndex="-1"
                aria-label={showCurrentPassword ? "Hide password" : "Show password"}
              >
                <i className={`fa ${showCurrentPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
            {errors.CurrentPassword && (
              <span className="field-error">
                <i className="fa fa-exclamation-circle"></i>
                {errors.CurrentPassword}
              </span>
            )}
          </div>

          {/* New Password */}
          <div className="form-group">
            <label htmlFor="newPassword">
              <i className="fa fa-key"></i>
              New Password <span className="required">*</span>
            </label>
            <div className="password-input-wrapper">
              <input
                type={showNewPassword ? "text" : "password"}
                id="newPassword"
                name="NewPassword"
                value={formData.NewPassword}
                onChange={handleChange}
                placeholder="Enter new password"
                className={errors.NewPassword ? 'error' : ''}
                disabled={isLoading || apiSuccess}
                autoComplete="new-password"
              />
              <button 
                type="button"
                className="toggle-password"
                onClick={() => togglePasswordVisibility('new')}
                disabled={isLoading}
                tabIndex="-1"
                aria-label={showNewPassword ? "Hide password" : "Show password"}
              >
                <i className={`fa ${showNewPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
            {errors.NewPassword && (
              <span className="field-error">
                <i className="fa fa-exclamation-circle"></i>
                {errors.NewPassword}
              </span>
            )}
          </div>

          {/* Password Strength Indicator */}
          {formData.NewPassword && (
            <div className="password-strength">
              <div className="strength-label">
                <span>Password Strength:</span>
                <span className={`strength-value ${strengthInfo.class}`}>
                  {strengthInfo.text}
                </span>
              </div>
              <div className="strength-bar">
                <div 
                  className={`strength-progress ${strengthInfo.class}`}
                  style={{ width: `${strengthInfo.percentage}%` }}
                  role="progressbar"
                  aria-valuenow={strengthInfo.percentage}
                  aria-valuemin="0"
                  aria-valuemax="100"
                ></div>
              </div>

              {/* Password Requirements Checklist */}
              <ul className="password-requirements">
                {passwordRequirements.map((req, index) => (
                  <li key={index} className={req.met ? 'valid' : ''}>
                    <i className={`fa ${req.met ? 'fa-check-circle' : 'fa-circle'}`}></i>
                    {req.text}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Confirm Password */}
          <div className="form-group">
            <label htmlFor="confirmPassword">
              <i className="fa fa-check-circle"></i>
              Confirm New Password <span className="required">*</span>
            </label>
            <div className="password-input-wrapper">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                name="ConfirmPassword"
                value={formData.ConfirmPassword}
                onChange={handleChange}
                placeholder="Confirm your new password"
                className={errors.ConfirmPassword ? 'error' : ''}
                disabled={isLoading || apiSuccess}
                autoComplete="new-password"
              />
              <button 
                type="button"
                className="toggle-password"
                onClick={() => togglePasswordVisibility('confirm')}
                disabled={isLoading}
                tabIndex="-1"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                <i className={`fa ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
            {errors.ConfirmPassword && (
              <span className="field-error">
                <i className="fa fa-exclamation-circle"></i>
                {errors.ConfirmPassword}
              </span>
            )}
          </div>

          {/* Password Match Indicator */}
          {formData.ConfirmPassword && formData.NewPassword === formData.ConfirmPassword && (
            <div className="password-match-success">
              <i className="fa fa-check-circle"></i>
              Passwords match
            </div>
          )}

          {/* {getUserId() && (
            <div className="user-id-info">
              <small>
                <i className="fa fa-id-card"></i> 
                User ID: {getUserId()}
              </small>
            </div>
          )} */}

          <div className="form-actions">
            <button 
              type="button" 
              className="btn-cancel" 
              onClick={handleCancel}
              disabled={isLoading}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="btn-change-password"
              disabled={isLoading || apiSuccess || !isFormValid()}
            >
              {isLoading ? (
                <>
                  <i className="fa fa-spinner fa-spin"></i>
                  Changing Password...
                </>
              ) : (
                <>
                  <i className="fa fa-save"></i>
                  Update Password
                </>
              )}
            </button>
          </div>
        </form>

        <div className="popup-footer">
          <p className="security-note">
            <i className="fa fa-shield-alt"></i>
            For your security, please choose a strong password you haven't used before
          </p>
        </div>
      </div>
    </>
  );
};

export default ChangePasswordPopup;