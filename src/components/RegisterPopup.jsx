import React, { useState, useEffect, useRef } from 'react';
import '../styles/RegisterPopup.css';

const RegisterPopup = ({ onClose, onRegister, onSwitchToLogin, onSignupSuccess }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '' // Added confirm password
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false); // Added
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [touched, setTouched] = useState({});

  const nameInputRef = useRef(null);
  const popupRef = useRef(null);

  const API_BASE_URL = 'https://dailyapi.indiastatquiz.com/api/ApiServices';

  // Password validation helper functions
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
      return { text: 'Weak', class: 'resister-weak', percentage: 20 };
    } else if (strength <= 40) {
      return { text: 'Fair', class: 'resister-fair', percentage: 40 };
    } else if (strength <= 60) {
      return { text: 'Good', class: 'resister-good', percentage: 60 };
    } else if (strength <= 80) {
      return { text: 'Strong', class: 'resister-strong', percentage: 80 };
    } else {
      return { text: 'Very Strong', class: 'resister-very-strong', percentage: 100 };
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
    if (nameInputRef.current) {
      nameInputRef.current.focus();
    }

    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  useEffect(() => {
    const strength = getPasswordStrength(formData.password);
    setPasswordStrength(strength);
  }, [formData.password]);

  const validateEmail = (email) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validateMobile = (mobile) =>
    /^[0-9]{10}$/.test(mobile);

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError('Full name is required');
      return false;
    }

    if (!validateEmail(formData.email)) {
      setError('Please enter a valid email address');
      return false;
    }

    if (!validateMobile(formData.mobile)) {
      setError('Please enter a valid 10-digit mobile number');
      return false;
    }

    // Password validation using consistent logic
    const passwordError = validatePassword(formData.password);
    if (passwordError) {
      setError(passwordError);
      return false;
    }

    // Confirm password validation
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const apiRequestData = [{
        apiname: "signup",
        Name: formData.name.trim(),
        Email: formData.email.toLowerCase().trim(),
        Mobile: formData.mobile.trim(),
        Password: formData.password,
        CreateUser: "1"
      }];

      const response = await fetch(`${API_BASE_URL}/ApiAll`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ Data: apiRequestData })
      });

      const result = await response.json();

      if (result.Status === 'Success') {
        setSuccess('Account created successfully! Redirecting to main page...');

        const userData = {
          name: formData.name,
          email: formData.email,
          mobile: formData.mobile,
          ...(result.Data && result.Data[0] ? result.Data[0] : {})
        };

        if (onRegister) {
          onRegister(userData);
        }

        if (onSignupSuccess) {
          setTimeout(() => {
            onSignupSuccess(userData);
          }, 1000);
        } else {
          setTimeout(() => {
            onClose();
          }, 1500);
        }
        
      } else {
        setError(result.Message || 'Registration failed');
        setLoading(false);
      }

    } catch (err) {
      setError('Unable to connect to server.');
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    // Restrict mobile to numbers only
    if (name === 'mobile') {
      const numbersOnly = value.replace(/[^0-9]/g, '');
      setFormData(prev => ({ ...prev, [name]: numbersOnly }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    if (error) setError('');

    setTouched(prev => ({
      ...prev,
      [name]: true
    }));
  };

  const handleBlur = (field) => {
    setTouched(prev => ({
      ...prev,
      [field]: true
    }));
  };

  const getPasswordStrengthText = () => {
    const info = getPasswordStrengthInfo(formData.password);
    return info.text;
  };

  const getPasswordStrengthColor = () => {
    const info = getPasswordStrengthInfo(formData.password);
    return info.class;
  };

  // Password requirements checklist
  const passwordRequirements = [
    { text: 'At least 6 characters', met: passwordValidations.minLength(formData.password) },
    { text: 'One lowercase letter', met: passwordValidations.hasLowercase(formData.password) },
    { text: 'One uppercase letter', met: passwordValidations.hasUppercase(formData.password) },
    { text: 'One number', met: passwordValidations.hasNumber(formData.password) },
    { text: 'One special character ($@#&!)', met: passwordValidations.hasSpecialChar(formData.password) }
  ];

  const strengthInfo = getPasswordStrengthInfo(formData.password);

  return (
    <>
      <div className="resister-overlay" onClick={onClose}></div>

      <div className="resister-popup resister-register-popup" ref={popupRef}>
        <button
          className="resister-close-btn"
          onClick={onClose}
        >
          ×
        </button>

        <div className="resister-popup-header">
          <h2>Create Account 📝</h2>
        </div>

        {success && (
          <div className="resister-success-message">
            {success}
          </div>
        )}

        {error && (
          <div className="resister-error-message">
            <span>{error}</span>
            <button
              className="resister-error-close"
              onClick={() => setError('')}
            >
              ×
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="resister-register-form">

          {/* Name */}
          <div className="resister-form-group">
            <label>Full Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              onBlur={() => handleBlur('name')}
              disabled={loading}
              ref={nameInputRef}
              className={touched.name && !formData.name ? 'resister-error' : ''}
            />
            {touched.name && !formData.name && (
              <small className="resister-error-text">Name is required</small>
            )}
          </div>

          {/* Email */}
          <div className="resister-form-group">
            <label>Email *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              onBlur={() => handleBlur('email')}
              disabled={loading}
              className={touched.email && !validateEmail(formData.email) ? 'resister-error' : ''}
            />
            {touched.email && !validateEmail(formData.email) && (
              <small className="resister-error-text">Invalid email</small>
            )}
          </div>

          {/* Mobile */}
          <div className="resister-form-group">
            <label>Mobile *</label>
            <input
              type="tel"
              name="mobile"
              value={formData.mobile}
              onChange={handleChange}
              onBlur={() => handleBlur('mobile')}
              maxLength="10"
              disabled={loading}
              className={touched.mobile && !validateMobile(formData.mobile) ? 'resister-error' : ''}
            />
            {touched.mobile && !validateMobile(formData.mobile) && (
              <small className="resister-error-text">Invalid mobile number</small>
            )}
          </div>

          {/* Password */}
          <div className="resister-form-group">
            <label>Password *</label>

            <div className="resister-password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                value={formData.password}
                onChange={handleChange}
                onBlur={() => handleBlur('password')}
                disabled={loading}
                className={touched.password && validatePassword(formData.password) ? 'resister-error' : ''}
              />
              <button
                type="button"
                className="resister-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {/* Password Strength Indicator */}
            {formData.password && (
              <div className="resister-password-strength">
                <div className="resister-strength-label">
                  <span>Password Strength:</span>
                  <span className={`resister-strength-value ${strengthInfo.class}`}>
                    {strengthInfo.text}
                  </span>
                </div>
                <div className="resister-strength-bar">
                  <div 
                    className={`resister-strength-progress ${strengthInfo.class}`}
                    style={{ width: `${strengthInfo.percentage}%` }}
                    role="progressbar"
                    aria-valuenow={strengthInfo.percentage}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  ></div>
                </div>

              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="resister-form-group">
            <label>Confirm Password *</label>

            <div className="resister-password-input-wrapper">
              <input
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                onBlur={() => handleBlur('confirmPassword')}
                disabled={loading}
                className={touched.confirmPassword && formData.password !== formData.confirmPassword ? 'resister-error' : ''}
              />
              <button
                type="button"
                className="resister-password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                {showConfirmPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            {touched.confirmPassword && formData.password !== formData.confirmPassword && (
              <small className="resister-error-text">Passwords do not match</small>
            )}

            {formData.confirmPassword && formData.password === formData.confirmPassword && (
              <small className="resister-success-text">
                ✓ Passwords match
              </small>
            )}
          </div>

          <button
            type="submit"
            className="resister-btn-register"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>

          <div className="resister-divider">or</div>

          <div className="resister-switch-link">
            Already have an account?
            <button
              type="button"
              className="resister-switch-btn"
              onClick={() => {
                onClose();
                if (onSwitchToLogin) onSwitchToLogin();
              }}
            >
              Sign in
            </button>
          </div>

        </form>
      </div>
    </>
  );
};

export default RegisterPopup;