import React, { useState, useEffect, useRef } from 'react';
import '../styles/EditProfilePopup.css';

const EditProfilePopup = ({ onClose, user, onUpdate }) => {
  // Helper function to extract user data
  const getUserValue = (obj, ...keys) => {
    for (const key of keys) {
      if (obj && obj[key] !== undefined && obj[key] !== null) return obj[key];
    }
    return '';
  };

  const [formData, setFormData] = useState({
    Id: getUserValue(user, 'id', 'Id', 'userId'),
    Name: getUserValue(user, 'name', 'Name', 'fullName'),
    Email: getUserValue(user, 'email', 'Email'),
    Mobile: getUserValue(user, 'mobile', 'Mobile', 'phone'),
    photo: getUserValue(user, 'photo', 'avatar', 'profilePic'),
    Password: '',
    ConfirmPassword: ''
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  // const [showPassword, setShowPassword] = useState(false);
  // const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Refs
  const nameInputRef = useRef(null);
  const popupRef = useRef(null);
  const fileInputRef = useRef(null);

  // API base URL
  const API_BASE_URL = 'https://dailyapi.indiastatquiz.com/api/ApiServices';

  // Focus name input when popup opens
  useEffect(() => {
    if (nameInputRef.current) {
      nameInputRef.current.focus();
    }

    // Click outside to close
    const handleClickOutside = (event) => {
      if (popupRef.current && !popupRef.current.contains(event.target) && 
          !event.target.classList.contains('overlay')) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Update form data when user prop changes
  useEffect(() => {
    if (user) {
      const photo = getUserValue(user, 'photo', 'avatar', 'profilePic');
      setFormData({
        Id: getUserValue(user, 'id', 'Id', 'userId'),
        Name: getUserValue(user, 'name', 'Name', 'fullName'),
        Email: getUserValue(user, 'email', 'Email'),
        Mobile: getUserValue(user, 'mobile', 'Mobile', 'phone'),
        photo: photo,
        Password: '',
        ConfirmPassword: ''
      });

      // Set preview URL if photo exists
      if (photo) {
        // Check if it's already a complete data URL
        if (photo.startsWith('data:')) {
          setPreviewUrl(photo);
        } 
        // Check if it's base64 without prefix (starts with /9j/ for JPEG or other base64 patterns)
        else if (photo.startsWith('/9j/') || photo.match(/^[A-Za-z0-9+/=]+$/)) {
          setPreviewUrl(`data:image/jpeg;base64,${photo}`);
        } 
        // Check if it's a URL
        else if (photo.startsWith('http')) {
          setPreviewUrl(photo);
        } 
        // Assume it's a path
        else if (photo) {
          setPreviewUrl(`${API_BASE_URL}${photo}`);
        }
      }
    }
  }, [user]);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      setError('Please select a valid image file (JPEG, PNG, or GIF)');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size should be less than 5MB');
      return;
    }

    setSelectedFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewUrl(reader.result); // This gives us the full data URL
    };
    reader.readAsDataURL(file);
    
    // Clear any previous errors
    setError('');
  };

  const handleRemovePhoto = () => {
    setSelectedFile(null);
    setPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Special handling for mobile to allow only digits
    if (name === 'Mobile') {
      const digits = value.replace(/\D/g, '');
      if (digits.length <= 10) {
        setFormData({
          ...formData,
          [name]: digits
        });
      }
    } else {
      setFormData({
        ...formData,
        [name]: value
      });
    }

    // Clear field error when user types
    if (fieldErrors[name]) {
      setFieldErrors({
        ...fieldErrors,
        [name]: ''
      });
    }
    
    // Clear general error
    if (error) setError('');
  };

  const validateForm = () => {
    const errors = {};
    let isValid = true;

    // Validate Name
    if (!formData.Name?.trim()) {
      errors.Name = 'Full name is required';
      isValid = false;
    } else if (formData.Name.trim().length < 2) {
      errors.Name = 'Name must be at least 2 characters';
      isValid = false;
    }

    // Validate Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.Email?.trim()) {
      errors.Email = 'Email address is required';
      isValid = false;
    } else if (!emailRegex.test(formData.Email)) {
      errors.Email = 'Please enter a valid email address';
      isValid = false;
    }

    // Validate Mobile
    if (!formData.Mobile?.trim()) {
      errors.Mobile = 'Mobile number is required';
      isValid = false;
    } else if (formData.Mobile.length !== 10) {
      errors.Mobile = 'Please enter a valid 10-digit mobile number';
      isValid = false;
    }

    // Validate Password (if provided)
    if (formData.Password) {
      if (formData.Password.length < 6) {
        errors.Password = 'Password must be at least 6 characters';
        isValid = false;
      }
      
      // Check if password contains at least one number and one letter
      const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)/;
      if (!passwordRegex.test(formData.Password)) {
        errors.Password = 'Password must contain at least one letter and one number';
        isValid = false;
      }
      
      // Check if passwords match
      if (formData.Password !== formData.ConfirmPassword) {
        errors.ConfirmPassword = 'Passwords do not match';
        isValid = false;
      }
    }

    setFieldErrors(errors);
    return isValid;
  };

  const convertToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        // Get the full data URL
        resolve(reader.result);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setIsSaving(true);
    setError('');
    setSuccess('');

    try {
      // Prepare base payload
      const payloadData = {
        apiname: 'updateProfile',
        Id: formData.Id,
        Name: formData.Name.trim(),
        Email: formData.Email.trim().toLowerCase(),
        Mobile: formData.Mobile.trim(),
        CreateUser: '1'
      };

      // Handle photo upload if new file selected
      if (selectedFile) {
        try {
          const fullDataUrl = await convertToBase64(selectedFile);
          // Extract just the base64 part for the API
          const base64Image = fullDataUrl.split(',')[1];
          payloadData.photo = base64Image;
          payloadData.photoName = selectedFile.name;
          payloadData.photoType = selectedFile.type;
        } catch (error) {
          console.error('Error converting image:', error);
          setError('Failed to process image. Please try again.');
          setIsSaving(false);
          return;
        }
      } else if (formData.photo && !previewUrl) {
        // If photo exists but preview is empty, keep existing photo
        // Extract base64 part if it's a data URL
        if (formData.photo.startsWith('data:')) {
          payloadData.photo = formData.photo.split(',')[1];
        } else {
          payloadData.photo = formData.photo;
        }
      }

      const payload = {
        Data: [payloadData]
      };

      // Add password only if provided
      if (formData.Password?.trim()) {
        payload.Data[0].Password = formData.Password;
      }

      // console.log('Sending payload:', payload);

      // Add timeout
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

      const data = await response.json();
      // console.log('Update response:', data);

      // Check success
      if (data.Status === 'Success' || data.status === 'Success' || data.success) {
        setSuccess('Profile updated successfully!');
        
        // Get updated user data from response
        const updatedUserData = data.Data?.[0] || {};
        
        // Prepare photo data for the frontend (full data URL if it's base64)
        let photoData = '';

        if (selectedFile && previewUrl) {
          // For new file upload, use the full data URL from preview
          photoData = previewUrl;
        } else if (updatedUserData.photo) {
          // If response has photo, check if it needs prefix
          if (updatedUserData.photo.startsWith('data:')) {
            photoData = updatedUserData.photo;
          } else if (updatedUserData.photo.startsWith('/9j/') || updatedUserData.photo.match(/^[A-Za-z0-9+/=]+$/)) {
            // It's base64 without prefix - add the prefix
            photoData = `data:image/jpeg;base64,${updatedUserData.photo}`;
          } else {
            photoData = updatedUserData.photo;
          }
        } else if (formData.photo && previewUrl) {
          // Keep existing photo that was already displayed
          photoData = previewUrl;
        } else if (formData.photo) {
          // Keep existing photo from form data
          if (formData.photo.startsWith('data:')) {
            photoData = formData.photo;
          } else if (formData.photo.startsWith('/9j/') || formData.photo.match(/^[A-Za-z0-9+/=]+$/)) {
            photoData = `data:image/jpeg;base64,${formData.photo}`;
          } else {
            photoData = formData.photo;
          }
        }

        // Prepare updated user object with full data URL for image
        const updatedUser = {
          id: formData.Id,
          name: formData.Name.trim(),
          email: formData.Email.trim().toLowerCase(),
          mobile: formData.Mobile.trim(),
          photo: photoData
        };

        // Update localStorage if user data is stored there
        try {
          const storedUser = localStorage.getItem('userData');
          if (storedUser) {
            const parsedUser = JSON.parse(storedUser);
            localStorage.setItem('userData', JSON.stringify({
              ...parsedUser,
              ...updatedUser
            }));
          }
        } catch (e) {
          console.error('Error updating localStorage:', e);
        }

        // Call parent callback with updated user data
        onUpdate(updatedUser);

        // Close after short delay to show success message
        setTimeout(() => {
          onClose();
        }, 1500);
        
      } else {
        setError(data.Message || data.message || 'Failed to update profile');
      }
    } catch (err) {
      console.error('Update error:', err);
      
      if (err.name === 'AbortError') {
        setError('Request timed out. Please check your connection.');
      } else if (err.message.includes('Failed to fetch')) {
        setError('Unable to connect to server. Please try again.');
      } else {
        setError(err.message || 'An error occurred. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (!isSaving) {
      onClose();
    }
  };

  return (
    <>
      <div className="overlay active" onClick={handleCancel}></div>
      <div className="popup edit-profile-popup" ref={popupRef}>
        <button 
          className="close-btn" 
          onClick={handleCancel} 
          disabled={isSaving}
          aria-label="Close"
        >
          ×
        </button>

        <div className="popup-header">
          <h2>Edit Profile</h2>
        </div>

        {/* Success Message */}
        {success && (
          <div className="success-message" role="alert">
            <i className="fa fa-check-circle"></i>
            <span>{success}</span>
          </div>
        )}

        {/* Error Message */}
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

        <form onSubmit={handleSubmit} className="edit-profile-form">
          {/* Profile Photo Section */}
          <div className="profile-photo-section">
            <div className="profile-photo-container">
              <div className="current-photo">
                {previewUrl ? (
                  <img 
                    src={previewUrl} 
                    alt="Profile Preview" 
                    className="profile-preview"
                  />
                ) : (
                  <div className="profile-placeholder">
                    <i className="fa fa-user-circle"></i>
                  </div>
                )}
              </div>
              
              <div className="photo-actions">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept="image/jpeg,image/jpg,image/png,image/gif"
                  style={{ display: 'none' }}
                  id="photo-upload"
                />
                <label htmlFor="photo-upload" className="photo-upload-label">
                  <i className="fa fa-camera"></i>
                  {selectedFile ? 'Change Photo' : 'Upload Photo'}
                </label>
                {previewUrl && (
                  <button 
                    type="button" 
                    className="photo-remove-btn"
                    onClick={handleRemovePhoto}
                  >
                    <i className="fa fa-trash"></i>
                    Remove
                  </button>
                )}
              </div>
              <small className="photo-hint">Max size: 5MB (JPG, PNG, GIF)</small>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="name">
              Full Name <span className="required">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="Name"
              value={formData.Name}
              onChange={handleChange}
              className={fieldErrors.Name ? 'error' : ''}
              disabled={isSaving}
              ref={nameInputRef}
              placeholder="Enter your full name"
            />
            {fieldErrors.Name && (
              <div className="field-error">
                <i className="fa fa-exclamation-circle"></i>
                {fieldErrors.Name}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="email">
              Email Address <span className="required">*</span>
            </label>
            <input
              type="email"
              id="email"
              name="Email"
              value={formData.Email}
              onChange={handleChange}
              className={fieldErrors.Email ? 'error' : ''}
              disabled={isSaving}
              placeholder="Enter your email"
            />
            {fieldErrors.Email && (
              <div className="field-error">
                <i className="fa fa-exclamation-circle"></i>
                {fieldErrors.Email}
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="mobile">
              Mobile Number <span className="required">*</span>
            </label>
            <input
              type="tel"
              id="mobile"
              name="Mobile"
              value={formData.Mobile}
              onChange={handleChange}
              maxLength="10"
              className={fieldErrors.Mobile ? 'error' : ''}
              disabled={isSaving}
              placeholder="Enter 10-digit mobile number"
            />
            <small className="input-hint">10-digit number without spaces or dashes</small>
            {fieldErrors.Mobile && (
              <div className="field-error">
                <i className="fa fa-exclamation-circle"></i>
                {fieldErrors.Mobile}
              </div>
            )}
          </div>

          {/* <div className="form-group password-section">
            <label>Change Password (Optional)</label>
            <div className="password-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                name="Password"
                value={formData.Password || ''}
                onChange={handleChange}
                placeholder="New password"
                disabled={isSaving}
                className={fieldErrors.Password ? 'error' : ''}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isSaving}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                <i className={`fa ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
            {fieldErrors.Password && (
              <div className="field-error">
                <i className="fa fa-exclamation-circle"></i>
                {fieldErrors.Password}
              </div>
            )}
          </div> */}

          {/* {formData.Password && (
            <div className="form-group">
              <label>Confirm New Password</label>
              <div className="password-input-wrapper">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="ConfirmPassword"
                  value={formData.ConfirmPassword || ''}
                  onChange={handleChange}
                  placeholder="Confirm new password"
                  disabled={isSaving}
                  className={fieldErrors.ConfirmPassword ? 'error' : ''}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={isSaving}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  <i className={`fa ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                </button>
              </div>
              {fieldErrors.ConfirmPassword && (
                <div className="field-error">
                  <i className="fa fa-exclamation-circle"></i>
                  {fieldErrors.ConfirmPassword}
                </div>
              )}
            </div>
          )} */}

          <div className="form-actions">
            <button 
              type="submit" 
              disabled={isSaving}
              className="btn-save"
            >
              {isSaving ? (
                <>
                  <i className="fa fa-spinner fa-spin"></i>
                  Updating...
                </>
              ) : (
                <>
                  <i className="fa fa-save"></i>
                  Update Profile
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
};

export default EditProfilePopup;