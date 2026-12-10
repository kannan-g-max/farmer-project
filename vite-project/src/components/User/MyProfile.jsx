import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  FileText,
  Compass,
  Hash,
  ShieldCheck,
  Pencil,
  Camera,
  Save,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sprout,
} from 'lucide-react';
import './MyProfile.css';

const MyProfile = () => {
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState(null);
  const [modalError, setModalError] = useState('');

  const [profile, setProfile] = useState({
    id: null,
    email: '',
    name: '',
    phone: '',
    location: '',
    latitude: '',
    longitude: '',
    bio: '',
    profileImage: ''
  });

  const [editedName, setEditedName] = useState("");
  const [editedBio, setEditedBio] = useState("");
  const [editedPhone, setEditedPhone] = useState("");
  const [editedLocation, setEditedLocation] = useState("");
  const [editedLatitude, setEditedLatitude] = useState("");
  const [editedLongitude, setEditedLongitude] = useState("");

  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userId = user.id;
  const accountStatus = localStorage.getItem('userStatus');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch(`http://localhost:8080/api/public/${userId}/profile`);
        if (response.ok) {
          const data = await response.json();
          setProfile(data);
          setEditedName(data.name || "");
          setEditedBio(data.bio || "");
          setEditedPhone(data.phone || "");
          setEditedLocation(data.location || "");
          setEditedLatitude(data.latitude ?? "");
          setEditedLongitude(data.longitude ?? "");
        } else {
          setStatusFeedback({
            type: 'error',
            text: 'Unable to load your profile details right now.'
          });
        }
      } catch (err) {
        console.error('Failed to fetch user profile:', err);
        setStatusFeedback({
          type: 'error',
          text: 'Network error while loading profile.'
        });
      } finally {
        setLoading(false);
      }
    };

    if (userId) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [userId]);

  const openEditModal = () => {
    setEditedName(profile.name || "");
    setEditedBio(profile.bio || "");
    setEditedPhone(profile.phone || "");
    setEditedLocation(profile.location || "");
    setEditedLatitude(profile.latitude ?? "");
    setEditedLongitude(profile.longitude ?? "");
    setModalError('');
    setShowModal(true);
  };

  const closeEditModal = () => {
    if (saving) return;
    setModalError('');
    setShowModal(false);
  };

  const saveProfile = async (e) => {
    if (e) e.preventDefault();
    setSaving(true);
    setModalError('');
    setStatusFeedback(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:8080/api/public/${userId}/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: editedName,
          bio: editedBio,
          phone: editedPhone,
          location: editedLocation,
          latitude: editedLatitude !== '' && editedLatitude !== null ? Number(editedLatitude) : null,
          longitude: editedLongitude !== '' && editedLongitude !== null ? Number(editedLongitude) : null,
          profileImage: profile.profileImage
        })
      });

      if (response.ok) {
        const updated = await response.json();
        setProfile(updated);
        const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
        localStorage.setItem('user', JSON.stringify({
          ...storedUser,
          name: updated.name
        }));
        setShowModal(false);
        setStatusFeedback({
          type: 'success',
          text: 'Profile changes saved successfully.'
        });
      } else {
        const errData = await response.json().catch(() => ({}));
        setModalError(errData.message || 'Failed to update profile.');
      }
    } catch (err) {
      console.error('Error updating profile:', err);
      setModalError('Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result;
      setProfile(prev => ({ ...prev, profileImage: base64Data }));
      setUploadingImage(true);
      setModalError('');

      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`http://localhost:8080/api/public/${userId}/profile`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            name: editedName || profile.name,
            bio: editedBio || profile.bio,
            phone: editedPhone || profile.phone,
            location: editedLocation || profile.location,
            latitude: editedLatitude !== '' && editedLatitude !== null ? Number(editedLatitude) : (profile.latitude || null),
            longitude: editedLongitude !== '' && editedLongitude !== null ? Number(editedLongitude) : (profile.longitude || null),
            profileImage: base64Data
          })
        });
        if (!response.ok) {
          console.error('Failed to save profile picture to database');
          setModalError('Failed to save profile picture.');
        } else {
          const updated = await response.json();
          setProfile(updated);
          setStatusFeedback({
            type: 'success',
            text: 'Profile photo updated.'
          });
        }
      } catch (err) {
        console.error('Error saving image:', err);
        setModalError('Network error while uploading profile photo.');
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="up-page">
        <div className="up-loading-card">
          <Loader2 size={30} className="up-spin" aria-hidden="true" />
          <h3>Loading Your Profile</h3>
          <p>Fetching your FarmerAGRI account details...</p>
        </div>
      </div>
    );
  }

  const displayName = profile.name || user.name || 'Customer Profile';
  const displayId = profile.id ?? userId;
  const avatarInitial = displayName ? displayName.trim().charAt(0).toUpperCase() : 'U';
  const hasCoordinates =
    profile.latitude !== null &&
    profile.latitude !== '' &&
    profile.latitude !== undefined &&
    profile.longitude !== null &&
    profile.longitude !== '' &&
    profile.longitude !== undefined;

  return (
    <div className="up-page">
      <header className="up-page-header">
        <div>
          <span className="up-eyebrow-pill">
            <Sprout size={14} aria-hidden="true" />
            <span>Customer Account</span>
          </span>
          <h1 className="up-page-title">My Profile</h1>
          <p className="up-page-subtitle">
            Manage your identity, contact details, and delivery address.
          </p>
        </div>

        <button
          type="button"
          className="up-primary-btn"
          onClick={openEditModal}
        >
          <Pencil size={16} aria-hidden="true" />
          <span>Edit Profile</span>
        </button>
      </header>

      {statusFeedback && (
        <div
          className={`up-feedback-banner ${statusFeedback.type === 'error' ? 'is-error' : 'is-success'}`}
          role={statusFeedback.type === 'error' ? 'alert' : 'status'}
        >
          {statusFeedback.type === 'error' ? (
            <AlertCircle size={18} aria-hidden="true" />
          ) : (
            <CheckCircle2 size={18} aria-hidden="true" />
          )}
          <span>{statusFeedback.text}</span>
          <button
            type="button"
            className="up-feedback-dismiss"
            onClick={() => setStatusFeedback(null)}
            aria-label="Dismiss notification"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Profile Hero Identity Card */}
      <section className="up-hero-card" aria-label="Profile overview">
        <div className="up-hero-accent-band">
          <div className="up-hero-accent-pattern" aria-hidden="true" />
          <div className="up-hero-badges">
            {accountStatus && (
              <span className="up-status-pill">
                <ShieldCheck size={14} aria-hidden="true" />
                <span>{accountStatus}</span>
              </span>
            )}
            {displayId && (
              <span className="up-id-pill">
                <Hash size={13} aria-hidden="true" />
                <span>ID: {displayId}</span>
              </span>
            )}
          </div>
        </div>

        <div className="up-hero-content">
          <div className="up-avatar-column">
            <div className="up-avatar-ring">
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={displayName}
                  className="up-avatar-img"
                />
              ) : (
                <div className="up-avatar-fallback" aria-label="Default user avatar">
                  {profile.name ? (
                    <span>{avatarInitial}</span>
                  ) : (
                    <User size={40} strokeWidth={1.8} />
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="up-avatar-edit-trigger"
              onClick={openEditModal}
              aria-label="Edit profile and photo"
              title="Edit profile and photo"
            >
              <Camera size={15} />
            </button>
          </div>

          <div className="up-hero-details">
            <h2 className="up-hero-name">{displayName}</h2>
            <p className="up-hero-bio">
              {profile.bio || 'No bio added yet. Add a short note about yourself in Edit Profile.'}
            </p>

            <div className="up-hero-quick-meta">
              <div className="up-quick-chip">
                <Mail size={15} aria-hidden="true" />
                <span>{profile.email || 'Email not provided'}</span>
              </div>
              <div className="up-quick-chip">
                <Phone size={15} aria-hidden="true" />
                <span>{profile.phone || 'Phone not added'}</span>
              </div>
              <div className="up-quick-chip">
                <MapPin size={15} aria-hidden="true" />
                <span>{profile.location || 'Location pending'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="up-section-divider" aria-hidden="true" />

      {/* Personal Information Section */}
      <section className="up-info-card" aria-labelledby="personal-info-heading">
        <div className="up-info-card-header">
          <div>
            <h3 id="personal-info-heading">Personal Information</h3>
            <p>Details synced with your FarmerAGRI customer profile.</p>
          </div>
          <button
            type="button"
            className="up-outline-btn"
            onClick={openEditModal}
          >
            <Pencil size={15} aria-hidden="true" />
            <span>Update Details</span>
          </button>
        </div>

        <div className="up-info-grid">
          <div className="up-info-item">
            <div className="up-info-icon" aria-hidden="true">
              <User size={18} />
            </div>
            <div className="up-info-text">
              <span className="up-info-label">Full Name</span>
              <strong className={`up-info-value ${!profile.name ? 'is-empty' : ''}`}>
                {profile.name || 'Not provided'}
              </strong>
            </div>
          </div>

          <div className="up-info-item">
            <div className="up-info-icon" aria-hidden="true">
              <Hash size={18} />
            </div>
            <div className="up-info-text">
              <span className="up-info-label">User ID</span>
              <strong className={`up-info-value ${!displayId ? 'is-empty' : ''}`}>
                {displayId ? `#${displayId}` : 'Unavailable'}
              </strong>
            </div>
          </div>

          <div className="up-info-item">
            <div className="up-info-icon" aria-hidden="true">
              <Mail size={18} />
            </div>
            <div className="up-info-text">
              <span className="up-info-label">Email Address</span>
              <strong className={`up-info-value ${!profile.email ? 'is-empty' : ''}`}>
                {profile.email || 'Not provided'}
              </strong>
            </div>
          </div>

          <div className="up-info-item">
            <div className="up-info-icon" aria-hidden="true">
              <Phone size={18} />
            </div>
            <div className="up-info-text">
              <span className="up-info-label">Phone Number</span>
              <strong className={`up-info-value ${!profile.phone ? 'is-empty' : ''}`}>
                {profile.phone || 'No phone number added yet'}
              </strong>
            </div>
          </div>

          <div className="up-info-item is-wide">
            <div className="up-info-icon" aria-hidden="true">
              <MapPin size={18} />
            </div>
            <div className="up-info-text">
              <span className="up-info-label">Delivery Address / Location</span>
              <strong className={`up-info-value ${!profile.location ? 'is-empty' : ''}`}>
                {profile.location || 'No delivery address added yet.'}
              </strong>
            </div>
          </div>

          <div className="up-info-item">
            <div className="up-info-icon is-gold" aria-hidden="true">
              <Compass size={18} />
            </div>
            <div className="up-info-text">
              <span className="up-info-label">Delivery Coordinates</span>
              <strong className={`up-info-value ${!hasCoordinates ? 'is-empty' : ''}`}>
                {hasCoordinates ? `${profile.latitude}, ${profile.longitude}` : 'Not configured'}
              </strong>
            </div>
          </div>

          <div className="up-info-item">
            <div className="up-info-icon is-gold" aria-hidden="true">
              <FileText size={18} />
            </div>
            <div className="up-info-text">
              <span className="up-info-label">Bio</span>
              <strong className={`up-info-value ${!profile.bio ? 'is-empty' : ''}`}>
                {profile.bio || 'No bio added yet'}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* Edit Profile Modal */}
      {showModal && (
        <div
          className="up-modal-backdrop"
          onClick={closeEditModal}
        >
          <div
            className="up-modal-card"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="up-edit-modal-title"
          >
            <div className="up-modal-header">
              <div>
                <span className="up-modal-eyebrow">Profile Settings</span>
                <h2 id="up-edit-modal-title">Edit Profile</h2>
              </div>
              <button
                type="button"
                className="up-modal-close"
                onClick={closeEditModal}
                disabled={saving}
                aria-label="Close edit profile modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveProfile} className="up-modal-form">
              <div className="up-modal-body">
                {modalError && (
                  <div className="up-modal-error" role="alert">
                    <AlertCircle size={16} aria-hidden="true" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="up-photo-uploader">
                  <div className="up-photo-preview">
                    {profile.profileImage ? (
                      <img src={profile.profileImage} alt={displayName} />
                    ) : (
                      <span>{avatarInitial}</span>
                    )}
                  </div>
                  <div className="up-photo-actions">
                    <button
                      type="button"
                      className="up-upload-btn"
                      onClick={() => document.getElementById("userImageInput").click()}
                      disabled={uploadingImage || saving}
                    >
                      {uploadingImage ? (
                        <>
                          <Loader2 size={16} className="up-spin" aria-hidden="true" />
                          <span>Uploading Photo...</span>
                        </>
                      ) : (
                        <>
                          <Camera size={16} aria-hidden="true" />
                          <span>Change Profile Photo</span>
                        </>
                      )}
                    </button>
                    <small>Select an image file to update your profile avatar.</small>
                  </div>
                  <input
                    type="file"
                    id="userImageInput"
                    style={{ display: "none" }}
                    accept="image/*"
                    onChange={handleImageUpload}
                  />
                </div>

                <div className="up-form-grid">
                  <div className="up-form-field is-full">
                    <label htmlFor="up-name-input">Full Name / Username</label>
                    <input
                      id="up-name-input"
                      type="text"
                      value={editedName}
                      onChange={(e) => setEditedName(e.target.value)}
                      placeholder="Enter your name"
                      className="up-input"
                      disabled={saving}
                    />
                  </div>

                  <div className="up-form-field is-full">
                    <label htmlFor="up-bio-input">Bio</label>
                    <textarea
                      id="up-bio-input"
                      value={editedBio}
                      onChange={(e) => setEditedBio(e.target.value)}
                      placeholder="Write a short bio..."
                      className="up-textarea"
                      rows={3}
                      disabled={saving}
                    />
                  </div>

                  <div className="up-form-field">
                    <label htmlFor="up-phone-input">Phone Number</label>
                    <input
                      id="up-phone-input"
                      type="text"
                      value={editedPhone}
                      onChange={(e) => setEditedPhone(e.target.value)}
                      placeholder="Enter phone number"
                      className="up-input"
                      disabled={saving}
                    />
                  </div>

                  <div className="up-form-field">
                    <label htmlFor="up-address-input">Delivery Address</label>
                    <input
                      id="up-address-input"
                      type="text"
                      value={editedLocation}
                      onChange={(e) => setEditedLocation(e.target.value)}
                      placeholder="Enter delivery address"
                      className="up-input"
                      disabled={saving}
                    />
                  </div>

                  <div className="up-form-field">
                    <label htmlFor="up-lat-input">Latitude</label>
                    <input
                      id="up-lat-input"
                      type="number"
                      step="any"
                      value={editedLatitude}
                      onChange={(e) => setEditedLatitude(e.target.value)}
                      placeholder="e.g. 9.9252"
                      className="up-input"
                      disabled={saving}
                    />
                  </div>

                  <div className="up-form-field">
                    <label htmlFor="up-lng-input">Longitude</label>
                    <input
                      id="up-lng-input"
                      type="number"
                      step="any"
                      value={editedLongitude}
                      onChange={(e) => setEditedLongitude(e.target.value)}
                      placeholder="e.g. 78.1198"
                      className="up-input"
                      disabled={saving}
                    />
                  </div>
                </div>
              </div>

              <div className="up-modal-footer">
                <button
                  type="button"
                  className="up-cancel-btn"
                  onClick={closeEditModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="up-save-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="up-spin" aria-hidden="true" />
                      <span>Saving Changes...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} aria-hidden="true" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyProfile;
