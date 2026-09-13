import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import toast from 'react-hot-toast';

import { issueService, analyzeImage } from '../services/issueService';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/useAuth';

// Helper to determine pin color based on Severity
const getSeverityColor = (severity) => {
  switch (severity?.toLowerCase()) {
    case 'critical': return '#dc2626';
    case 'high': return '#ea580c';
    case 'medium': return '#d97706';
    case 'low': return '#16a34a';
    default: return '#2563eb';
  }
};

// Custom SVG Pin Icon Generator
const createCustomPinIcon = (severity) => {
  const color = getSeverityColor(severity);
  const svgHtml = `
    <svg width="30" height="42" viewBox="0 0 24 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="filter: drop-shadow(0px 3px 5px rgba(0,0,0,0.35));">
      <path d="M12 0C5.37 0 0 5.37 0 12C0 21 12 36 12 36C12 36 24 21 24 12C24 5.37 18.63 0 12 0Z" fill="${color}"/>
      <circle cx="12" cy="12" r="5" fill="white"/>
    </svg>
  `;

  return L.divIcon({
    html: svgHtml,
    className: 'custom-colored-pin',
    iconSize: [30, 42],
    iconAnchor: [15, 42],
    popupAnchor: [0, -38]
  });
};

// Map controller to smoothly re-center map view
const MapController = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, 15, { duration: 1.2 });
  }, [center, map]);
  return null;
};

// Ensures map recalculates canvas size on screen resize/orientation changes
const MapResizeHandler = () => {
  const map = useMap();
  useEffect(() => {
    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);
    
    const timer = setTimeout(() => map.invalidateSize(), 250);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, [map]);
  return null;
};

// Map click listener to select coordinates for new pin
const MapClickListener = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      onMapClick([e.latlng.lat, e.latlng.lng]);
    },
  });
  return null;
};

const Home = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const [selectedPin, setSelectedPin] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [mapCenter, setMapCenter] = useState([17.3850, 78.4867]);
  const [userLocationMarker, setUserLocationMarker] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  // New Pin Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [photoInputType, setPhotoInputType] = useState('file');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [newPin, setNewPin] = useState({
    title: '',
    category: 'Waste',
    severity: 'Medium',
    lat: '17.3850',
    lng: '78.4867',
    imageUrl: '',
  });

  // Predictive Hazard Layer
  const [showHazardLayer, setShowHazardLayer] = useState(false);
  const [hazardZones, setHazardZones] = useState([]);

  // IoT Sensors Layer
  const [showIoTSensors, setShowIoTSensors] = useState(false);
  const [iotSensors, setIoTSensors] = useState([]);

  // --- FETCH MAP PINS FROM API ---
  useEffect(() => {
    fetchPins();
    loadHazardForecast();
    loadIoTSensors();
  }, []);

  const loadHazardForecast = async () => {
    try {
      const data = await issueService.getPredictiveHazards();
      if (data?.forecast) setHazardZones(data.forecast);
    } catch { /* optional layer */ }
  };

  const loadIoTSensors = async () => {
    try {
      const data = await issueService.getIoTSensors();
      if (data?.sensors) setIoTSensors(data.sensors);
    } catch { /* optional */ }
  };

  // Re-fetch all issues
  const loadIssues = async () => {
    try {
      const data = await issueService.getAllIssues();
      setIssues(data);
    } catch (err) {
      toast.error('Failed to load map pins');
    } finally {
      setLoading(false);
    }
  };

  // Voice-to-Text State
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');

  // Voice Reporting Handler — works on Android Chrome & iOS Safari
  const handleVoiceRecord = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice Reporting requires Chrome on Android or Safari on iOS.');
      return;
    }

    // Request microphone permission explicitly first for Android
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(() => startRecognition(SpeechRecognition))
        .catch(() => toast.error('🎙️ Mic access denied. Please allow microphone permission in your browser settings.'));
    } else {
      startRecognition(SpeechRecognition);
    }
  };

  const startRecognition = (SpeechRecognition) => {
    const recognition = new SpeechRecognition();
    // Use the device's system language for best multilingual accuracy
    recognition.lang = navigator.language || 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    // continuous = false so it auto-stops after a sentence (better UX on mobile)
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsRecording(true);
      toast(`🎙️ Listening in ${recognition.lang}... Speak now!`, { duration: 5000 });
    };

    recognition.onresult = async (event) => {
      const transcript = event.results[0][0].transcript;
      setVoiceTranscript(transcript);
      const tid = toast.loading('🤖 AI is extracting details...');
      try {
        const parsed = await issueService.parseVoiceReport(transcript);
        setNewPin(prev => ({
          ...prev,
          title: parsed.title || transcript.slice(0, 50),
          category: parsed.category || prev.category,
          severity: parsed.severity || prev.severity
        }));
        toast.success('✨ Details auto-filled by AI!', { id: tid });
      } catch (e) {
        toast.error('AI parse failed — using transcript as title.', { id: tid });
        setNewPin(prev => ({ ...prev, title: transcript.slice(0, 60) }));
      }
    };

    recognition.onerror = (e) => {
      setIsRecording(false);
      if (e.error === 'not-allowed') {
        toast.error('🎙️ Microphone blocked. Enable mic access in browser settings.');
      } else if (e.error === 'network') {
        toast.error('🎙️ Network error. Voice recognition needs internet.');
      } else {
        toast.error('Voice error: ' + e.error);
      }
    };

    recognition.onend = () => setIsRecording(false);

    recognition.start();
  };

  const handleAnalyzeImage = async () => {
    if (!newPin.imageUrl) return;
    setIsAnalyzing(true);
    const toastId = toast.loading('🤖 AI is analyzing your image...');
    try {
      const result = await analyzeImage(newPin.imageUrl);
      setNewPin(prev => ({ 
        ...prev, 
        category: result.category || prev.category, 
        severity: result.severity || prev.severity 
      }));
      toast.success(
        <div>
          <b>AI Analysis Complete!</b>
          <p style={{ margin: '4px 0 0' }}>{result.reason}</p>
        </div>,
        { id: toastId, duration: 6000 }
      );
    } catch (err) {
      toast.error('AI analysis failed. Please categorize manually.', { id: toastId });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const fetchPins = async () => {
    try {
      setLoading(true);
      const data = await issueService.getAllIssues();
      setIssues(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error('Failed to load map pins: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpvote = async (issueId) => {
    try {
      const data = await issueService.upvoteIssue(issueId);
      setIssues(issues.map(issue => 
        (issue._id || issue.id) === issueId ? { ...issue, upvotes: data.upvotes } : issue
      ));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteIssue = async (issueId) => {
    if (!window.confirm('Are you sure you want to delete this report? This action cannot be undone.')) {
      return;
    }
    try {
      await issueService.deleteIssue(issueId);
      setIssues(issues.filter(issue => (issue._id || issue.id) !== issueId));
      if (selectedPin && (selectedPin._id || selectedPin.id) === issueId) {
        setSelectedPin(null);
      }
      toast.success('Report deleted successfully');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddComment = async (issueId, text) => {
    try {
      const newComment = await issueService.addComment(issueId, text);
      setIssues(issues.map(issue => {
        if ((issue._id || issue.id) === issueId) {
          return { ...issue, comments: [...(issue.comments || []), newComment] };
        }
        return issue;
      }));
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleFollowIssue = async (issueId) => {
    try {
      const res = await issueService.followIssue(issueId);
      toast.success(res.message || 'Subscribed to live status updates for this report!', { icon: '🔔' });
    } catch (err) {
      toast.error('Failed to subscribe: ' + err.message);
    }
  };

  const filteredIssues = activeFilter === 'All' 
    ? issues 
    : issues.filter(issue => issue.status === activeFilter);

  // File upload to Cloudinary via backend API
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast.error('Please select a valid image file.');
        e.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size exceeds 5MB limit.');
        e.target.value = '';
        return;
      }
      
      const toastId = toast.loading('Uploading image to cloud...');
      try {
        const uploadedUrl = await issueService.uploadImage(file);
        setNewPin(prev => ({ ...prev, imageUrl: uploadedUrl }));
        toast.success('Image attached successfully!', { id: toastId });
      } catch (err) {
        toast.error('Failed to upload image. Please try again.', { id: toastId });
      }
      e.target.value = '';
    }
  };

  const handleSearchLocation = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`
      );
      const data = await response.json();

      if (data && data.length > 0) {
        const { lat, lon, display_name } = data[0];
        const newCoords = [parseFloat(lat), parseFloat(lon)];
        setMapCenter(newCoords);
        setUserLocationMarker({ lat: parseFloat(lat), lng: parseFloat(lon), label: display_name });
        toast.success('Found location!');
      } else {
        toast.error('Location not found.');
      }
    } catch (err) {
      toast.error('Failed to search location.');
    } finally {
      setIsSearching(false);
    }
  };

  const [isLocating, setIsLocating] = useState(false);

  const handleLocateMe = (fillPinForm = false) => {
    if (!navigator.geolocation) {
      return toast.error('Geolocation is not supported by your browser.');
    }

    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      toast('💡 On mobile devices, browsers require HTTPS for GPS access.', { icon: 'ℹ️', duration: 5000 });
    }

    setIsLocating(true);
    const toastId = toast.loading('📍 Accessing GPS location...');

    const onSuccess = (pos) => {
      const coords = [pos.coords.latitude, pos.coords.longitude];
      setMapCenter(coords);
      setUserLocationMarker({ 
        lat: coords[0], 
        lng: coords[1], 
        label: `Your Location (±${Math.round(pos.coords.accuracy || 10)}m)` 
      });
      setNewPin(prev => ({
        ...prev,
        lat: coords[0].toFixed(5),
        lng: coords[1].toFixed(5)
      }));
      setIsLocating(false);
      toast.success('📍 Located your position!', { id: toastId });
    };

    const onError = (err) => {
      // If High Accuracy failed on mobile, retry with low accuracy (Cell/WiFi)
      navigator.geolocation.getCurrentPosition(
        onSuccess,
        (fallbackErr) => {
          setIsLocating(false);
          if (fallbackErr.code === 1) {
            toast.error('Location permission denied. Please allow location access in your browser settings.', { id: toastId, duration: 6000 });
          } else if (fallbackErr.code === 2) {
            toast.error('Location unavailable. Please check if your phone GPS/Location is enabled.', { id: toastId, duration: 6000 });
          } else if (fallbackErr.code === 3) {
            toast.error('GPS request timed out. Please try again or tap on the map.', { id: toastId, duration: 5000 });
          } else {
            toast.error('Unable to retrieve location: ' + fallbackErr.message, { id: toastId });
          }
        },
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 60000 }
      );
    };

    // First attempt: High Accuracy GPS (fast timeout of 7s)
    navigator.geolocation.getCurrentPosition(
      onSuccess,
      onError,
      { enableHighAccuracy: true, timeout: 7000, maximumAge: 10000 }
    );
  };

  const handleMapClick = (coords) => {
    setNewPin(prev => ({
      ...prev,
      lat: coords[0].toFixed(5),
      lng: coords[1].toFixed(5)
    }));
    setIsModalOpen(true);
  };

  const [sentimentData, setSentimentData] = useState({});
  const [isFetchingSentiment, setIsFetchingSentiment] = useState(false);
  const [bypassedDuplicate, setBypassedDuplicate] = useState(false);

  // --- SUBMIT NEW PIN TO API ---
  const handleCreatePin = async (e) => {
    e.preventDefault();
    if (!newPin.title.trim()) return toast.error('Please enter an issue title.');

    try {
      setIsSubmitting(true);
      const payload = {
        title: newPin.title,
        category: newPin.category,
        severity: newPin.severity,
        lat: parseFloat(newPin.lat),
        lng: parseFloat(newPin.lng),
        imageUrl: newPin.imageUrl.trim()
      };

      if (!bypassedDuplicate) {
        try {
          const dupRes = await issueService.aiDuplicateCheck({
            title: payload.title,
            category: payload.category,
            lat: payload.lat,
            lng: payload.lng
          });
          if (dupRes) {
            toast.error(
              <div>
                <b>Possible Duplicate Found!</b>
                <p style={{ margin: '4px 0' }}>AI Match: {dupRes.aiMatchReason}</p>
                <button 
                  onClick={() => { setBypassedDuplicate(true); toast.dismiss(); }} 
                  style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', marginTop: '5px' }}
                >
                  Submit Anyway
                </button>
              </div>,
              { duration: 8000 }
            );
            setIsSubmitting(false);
            return;
          }
        } catch (err) {
          console.warn('Duplicate check failed', err);
        }
      }
      
      const createdPin = await issueService.createIssue(payload);
      
      // Handle Auto-Cluster merge response
      if (createdPin.isMerged) {
        toast.success(
          <div>
            <b>🛡️ AI Auto-Clustered!</b>
            <p style={{ margin: '4px 0', fontSize: '0.85rem' }}>{createdPin.message}</p>
          </div>,
          { duration: 6000 }
        );
        await loadIssues();
        setIsModalOpen(false);
        setBypassedDuplicate(false);
      } else {
        setIssues([createdPin, ...issues]);
        setMapCenter([createdPin.lat || payload.lat, createdPin.lng || payload.lng]);
        setSelectedPin(createdPin);
        setIsModalOpen(false);
        setBypassedDuplicate(false);
        toast.success('📌 Pin dropped successfully!');
      }
      
      // Reset Form
      setNewPin({
        title: '',
        category: 'Waste',
        severity: 'Medium',
        lat: mapCenter[0].toFixed(5),
        lng: mapCenter[1].toFixed(5),
        imageUrl: '',
      });
    } catch (err) {
      if (err.duplicate) {
        toast.error(
          <div>
            <b>Similar Issue Nearby</b>
            <p>A report for "{err.duplicate.title}" already exists within 500m.</p>
          </div>
        );
      } else {
        toast.error(err.message || 'Failed to create pin.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFetchSentiment = async (issueId) => {
    setIsFetchingSentiment(true);
    try {
      const data = await issueService.getSentiment(issueId);
      setSentimentData(prev => ({ ...prev, [issueId]: data }));
    } catch (err) {
      toast.error(err.message || 'Failed to load sentiment');
    } finally {
      setIsFetchingSentiment(false);
    }
  };

  return (
    <div className="home-container">
      {/* Sidebar Bulletin */}
      <aside className="home-sidebar">
        <div className="sidebar-header">
          <h2>Local Reports</h2>
          <button className="btn-report" onClick={() => setIsModalOpen(true)}>
            + New Pin
          </button>
        </div>

        <div className="filter-tabs">
          {['All', 'Pending', 'In Progress', 'Resolved'].map(status => (
            <button
              key={status}
              className={`filter-tab ${activeFilter === status ? 'active' : ''}`}
              onClick={() => setActiveFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="issues-list">
          {loading ? (
            <Spinner label="Fetching map pins..." />
          ) : filteredIssues.length > 0 ? (
            filteredIssues.map((issue) => (
              <div 
                key={issue._id || issue.id} 
                className={`issue-card ${selectedPin?._id === issue._id ? 'selected' : ''}`}
                onClick={() => {
                  setSelectedPin(issue);
                  setMapCenter([issue.lat, issue.lng]);
                }}
              >
                {issue.imageUrl && (
                  <div className="issue-card-image">
                    <img
                      src={issue.imageUrl}
                      alt={issue.title}
                      onError={e => { e.currentTarget.parentElement.style.display = 'none'; }}
                    />
                  </div>
                )}
                <div className="issue-card-header">
                  <span className={`status-badge ${issue.status?.toLowerCase().replace(' ', '-')}`}>
                    {issue.status}
                  </span>
                  <span className="issue-date">{issue.createdAt ? issue.createdAt.split('T')[0] : issue.date}</span>
                </div>
                <h3 className="issue-title">{issue.title}</h3>
                <div className="issue-meta">
                  <span className="issue-category">🏷️ {issue.category}</span>
                  <span className={`severity-dot ${issue.severity?.toLowerCase()}`}>
                    ● {issue.severity}
                  </span>
                </div>
                
                <div className="issue-actions" style={{ marginTop: '10px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUpvote(issue._id || issue.id);
                    }}
                    style={{ background: 'none', border: '1px solid #cbd5e1', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer', fontSize: '0.85rem' }}
                  >
                    👍 {issue.upvotes?.length || 0}
                  </button>
                  <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', alignItems: 'center' }}>
                    💬 {issue.comments?.length || 0}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFollowIssue(issue._id || issue.id);
                    }}
                    title="Get notified when this issue is resolved"
                    style={{
                      background: '#f0f9ff',
                      color: '#0284c7',
                      border: '1px solid #bae6fd',
                      borderRadius: '4px',
                      padding: '3px 8px',
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                      fontWeight: '600',
                      marginLeft: 'auto',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    🔔 Follow Updates
                  </button>
                  {user && (issue.userId === user._id || user.role === 'admin' || user.role === 'superadmin' || user.isAdmin) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteIssue(issue._id || issue.id);
                      }}
                      title="Delete this report"
                      style={{
                        background: '#fef2f2',
                        color: '#ef4444',
                        border: '1px solid #fecaca',
                        borderRadius: '4px',
                        padding: '3px 8px',
                        cursor: 'pointer',
                        fontSize: '0.78rem',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      🗑️ Delete
                    </button>
                  )}
                </div>
                
                {selectedPin?._id === issue._id && (
                  <div className="issue-comments" style={{ marginTop: '15px', borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <h4 style={{ margin: 0 }}>Comments</h4>
                      {issue.comments?.length >= 3 && !sentimentData[issue._id || issue.id] && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleFetchSentiment(issue._id || issue.id); }}
                          disabled={isFetchingSentiment}
                          style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '12px', background: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0', cursor: 'pointer' }}
                        >
                          {isFetchingSentiment ? '🤖 Analyzing...' : '🤖 AI Sentiment'}
                        </button>
                      )}
                    </div>

                    {sentimentData[issue._id || issue.id] && (
                      <div style={{ padding: '8px', background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '10px', fontSize: '0.85rem' }}>
                        <strong>🤖 Community Sentiment: </strong> 
                        <span style={{ 
                          color: sentimentData[issue._id || issue.id].sentiment === 'positive' ? '#16a34a' : 
                                sentimentData[issue._id || issue.id].sentiment === 'negative' ? '#dc2626' : '#d97706',
                          textTransform: 'capitalize', fontWeight: 'bold'
                        }}>
                          {sentimentData[issue._id || issue.id].sentiment}
                        </span>
                        <p style={{ margin: '4px 0 0', color: '#475569' }}>"{sentimentData[issue._id || issue.id].summary}"</p>
                      </div>
                    )}

                    <div style={{ maxHeight: '150px', overflowY: 'auto', marginBottom: '10px' }}>
                      {issue.comments?.length > 0 ? issue.comments.map(c => (
                        <div key={c.id} style={{ 
                          fontSize: '0.85rem', marginBottom: '8px', padding: '6px', borderRadius: '4px',
                          background: c.isBot ? '#eff6ff' : '#f8fafc',
                          border: c.isBot ? '1px solid #bfdbfe' : 'none'
                        }}>
                          <strong style={{ color: c.isBot ? '#1d4ed8' : 'inherit' }}>
                            {c.isBot ? '🏛️ ' : ''}{c.name}
                          </strong>
                          {c.isBot && (
                            <span style={{ marginLeft: '6px', fontSize: '0.7rem', background: '#1d4ed8', color: '#fff', padding: '1px 5px', borderRadius: '3px', fontWeight: 'bold' }}>
                              AI BOT
                            </span>
                          )}
                          {' '}<span style={{ color: '#94a3b8' }}>{new Date(c.createdAt).toLocaleDateString()}</span>
                          <p style={{ margin: '2px 0 0 0' }}>{c.text}</p>
                        </div>
                      )) : <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>No comments yet.</p>}
                    </div>
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      handleAddComment(issue._id || issue.id, e.target.comment.value);
                      e.target.reset();
                    }} style={{ display: 'flex', gap: '5px' }}>
                      <input name="comment" type="text" placeholder="Add a comment..." required style={{ flex: 1, padding: '6px', borderRadius: '4px', border: '1px solid #cbd5e1' }} onClick={(e) => e.stopPropagation()} />
                      <button type="submit" style={{ padding: '6px 12px', background: '#2563eb', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }} onClick={(e) => e.stopPropagation()}>Send</button>
                    </form>
                  </div>
                )}
              </div>
            ))
          ) : (
            <p style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b' }}>No reports found.</p>
          )}
        </div>
      </aside>

      {/* Main Responsive Map Area */}
      <main className="map-area">
        <div className="map-search-overlay">
          <form onSubmit={handleSearchLocation} className="search-form">
            <input
              type="text"
              placeholder="Search address, area, or city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="map-search-input"
            />
            <button type="submit" className="btn-search-map" disabled={isSearching}>
              {isSearching ? '⌛' : '🔍 Search'}
            </button>
          </form>
          <button onClick={handleLocateMe} className="btn-locate-me">📍 Locate Me</button>
          <button 
            onClick={() => setShowHazardLayer(p => !p)}
            style={{
              padding: '8px 14px',
              background: showHazardLayer ? '#dc2626' : '#f8fafc',
              color: showHazardLayer ? '#fff' : '#475569',
              border: `1px solid ${showHazardLayer ? '#dc2626' : '#cbd5e1'}`,
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: '700',
              cursor: 'pointer',
              marginLeft: '6px'
            }}
          >
            🔮 {showHazardLayer ? 'Hide Hazard Forecast' : 'AI Hazard Forecast'}
          </button>
          <button 
            onClick={() => setShowIoTSensors(p => !p)}
            style={{
              padding: '8px 14px',
              background: showIoTSensors ? '#0284c7' : '#f8fafc',
              color: showIoTSensors ? '#fff' : '#475569',
              border: `1px solid ${showIoTSensors ? '#0284c7' : '#cbd5e1'}`,
              borderRadius: '8px',
              fontSize: '0.85rem',
              fontWeight: '700',
              cursor: 'pointer',
              marginLeft: '6px'
            }}
          >
            📡 {showIoTSensors ? 'Hide IoT Sensors' : 'Live IoT Sensors'}
          </button>
        </div>

        <MapContainer center={mapCenter} zoom={14} style={{ width: '100%', height: '100%' }} zoomControl={false} preferCanvas={true}>
          <MapController center={mapCenter} />
          <MapResizeHandler />
          <MapClickListener onMapClick={handleMapClick} />
          
          <TileLayer 
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' 
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" 
            keepBuffer={4}
            updateWhenZooming={false}
            updateWhenIdle={true}
          />
          
          {userLocationMarker && (
            <Marker position={[userLocationMarker.lat, userLocationMarker.lng]}>
              <Popup>{userLocationMarker.label}</Popup>
            </Marker>
          )}

          <MarkerClusterGroup
            chunkedLoading
            maxClusterRadius={50}
            spiderfyOnMaxZoom={true}
          >
            {filteredIssues.map((issue) => (
              <Marker 
                key={issue._id || issue.id} 
                position={[issue.lat, issue.lng]}
                icon={createCustomPinIcon(issue.severity)}
                eventHandlers={{ click: () => setSelectedPin(issue) }}
              >
                <Popup>
                  <div className="map-popup-content">
                    {issue.imageUrl && (
                      <img
                        src={issue.imageUrl}
                        alt={issue.title}
                        className="popup-image"
                        style={{ width: '100%', height: '120px', objectFit: 'cover', borderRadius: '6px', marginBottom: '8px' }}
                        onError={e => { e.currentTarget.style.display = 'none'; }}
                      />
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={`status-badge ${issue.status?.toLowerCase().replace(' ', '-')}`}>
                        {issue.status}
                      </span>
                      {issue.aiPriorityScore && (
                        <span style={{ 
                          fontSize: '0.75rem', fontWeight: 'bold', padding: '2px 6px', borderRadius: '4px',
                          background: issue.aiPriorityScore >= 7 ? '#fef2f2' : issue.aiPriorityScore <= 3 ? '#f1f5f9' : '#fffbeb',
                          color: issue.aiPriorityScore >= 7 ? '#dc2626' : issue.aiPriorityScore <= 3 ? '#64748b' : '#d97706',
                          border: `1px solid ${issue.aiPriorityScore >= 7 ? '#fca5a5' : issue.aiPriorityScore <= 3 ? '#cbd5e1' : '#fcd34d'}`
                        }}>
                          🧠 Score: {issue.aiPriorityScore}/10
                        </span>
                      )}
                    </div>
                    <h4 style={{ margin: '6px 0' }}>{issue.title}</h4>
                    <p style={{ fontSize: '0.85rem', margin: '2px 0' }}><strong>Severity:</strong> <span style={{ color: getSeverityColor(issue.severity), fontWeight: 'bold' }}>{issue.severity}</span></p>
                    <p style={{ fontSize: '0.85rem', margin: '2px 0' }}><strong>Category:</strong> {issue.category}</p>
                    {issue.aiDepartment && (
                      <p style={{ fontSize: '0.85rem', margin: '2px 0', color: '#0f172a', fontWeight: '500' }}>
                        🏢 Routed: {issue.aiDepartment}
                      </p>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MarkerClusterGroup>

          {/* Predictive AI Hazard Forecast Layer */}
          {showHazardLayer && hazardZones.map((zone, idx) => {
            const riskColor = zone.riskLevel === 'Critical' ? '#dc2626' : zone.riskLevel === 'High' ? '#ea580c' : '#f59e0b';
            return (
              <Circle
                key={`hazard-${idx}`}
                center={[zone.lat, zone.lng]}
                radius={500}
                pathOptions={{
                  color: riskColor,
                  fillColor: riskColor,
                  fillOpacity: 0.18,
                  weight: 2,
                  dashArray: '8 4'
                }}
              >
                <Popup>
                  <div style={{ minWidth: '200px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '18px' }}>🔮</span>
                      <strong style={{ color: '#0f172a' }}>AI Hazard Forecast</strong>
                    </div>
                    <p style={{ margin: '2px 0', fontSize: '0.85rem' }}><strong>Zone:</strong> {zone.area}</p>
                    <p style={{ margin: '2px 0', fontSize: '0.85rem' }}>
                      <strong>Risk:</strong>{' '}
                      <span style={{ color: riskColor, fontWeight: 'bold' }}>{zone.riskLevel}</span>
                    </p>
                    <p style={{ margin: '2px 0', fontSize: '0.85rem' }}><strong>Category:</strong> {zone.predictedCategory}</p>
                    <p style={{ margin: '6px 0 2px', fontSize: '0.8rem', color: '#475569', fontStyle: 'italic' }}>
                      "{zone.forecastReason}"
                    </p>
                    <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#059669', fontWeight: '600' }}>
                      ✅ {zone.preventativeAction}
                    </p>
                  </div>
                </Popup>
              </Circle>
            );
          })}

          {/* IoT Sensors Layer */}
          {showIoTSensors && iotSensors.map((sensor) => {
            const statusColor = sensor.status.includes('Normal') || sensor.status.includes('Good') || sensor.status.includes('Clear') || sensor.status.includes('Acceptable') ? '#16a34a' : 
                                sensor.status.includes('Moderate') ? '#d97706' : '#dc2626';
            
            // Create a custom pulsing icon for sensors
            const sensorIcon = L.divIcon({
              className: 'custom-sensor-icon',
              html: `<div style="background:${statusColor}; width:20px; height:20px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:white; font-size:12px; box-shadow: 0 0 10px ${statusColor}; border: 2px solid white;">${sensor.icon}</div>`,
              iconSize: [20, 20],
              iconAnchor: [10, 10]
            });

            return (
              <Marker key={sensor.id} position={[sensor.lat, sensor.lng]} icon={sensorIcon}>
                <Popup>
                  <div style={{ minWidth: '150px', textAlign: 'center' }}>
                    <div style={{ fontSize: '24px', marginBottom: '4px' }}>{sensor.icon}</div>
                    <strong style={{ color: '#0f172a', display: 'block', fontSize: '1rem' }}>{sensor.type} Node</strong>
                    <div style={{ margin: '8px 0', fontSize: '1.2rem', fontWeight: '900', color: '#0284c7' }}>
                      {sensor.reading}
                    </div>
                    <span style={{ 
                      background: statusColor, color: '#fff', padding: '2px 8px', 
                      borderRadius: '12px', fontSize: '0.75rem', fontWeight: 'bold' 
                    }}>
                      {sensor.status}
                    </span>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </main>

      {/* New Pin Dropper Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>📌 Drop Environmental Pin</h3>
              <button className="btn-close" onClick={() => setIsModalOpen(false)}>✕</button>
            </div>
            
            <form onSubmit={handleCreatePin} className="modal-form">
              <label>Issue Title or Voice Report</label>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <input 
                  type="text" 
                  placeholder="e.g., Overflowing Trash Bin" 
                  value={newPin.title || ''}
                  onChange={(e) => setNewPin({ ...newPin, title: e.target.value })}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  required
                />
                <button 
                  type="button" 
                  onClick={handleVoiceRecord}
                  disabled={isRecording}
                  title="Speak to auto-fill report"
                  style={{ 
                    padding: '0 16px', background: isRecording ? '#ef4444' : '#1e3a8a', 
                    color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer',
                    fontWeight: 'bold', fontSize: '1.2rem'
                  }}
                >
                  {isRecording ? '🎙️...' : '🎙️'}
                </button>
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label>Add Incident Photo (Optional)</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <button 
                    type="button" 
                    onClick={() => { setPhotoInputType('file'); setNewPin({ ...newPin, imageUrl: '' }); }}
                    style={{ padding: '4px 12px', fontSize: '0.8rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: photoInputType === 'file' ? '#2563eb' : '#f8fafc', color: photoInputType === 'file' ? '#fff' : '#334155', cursor: 'pointer' }}
                  >
                    📁 Upload File
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setPhotoInputType('camera'); setNewPin({ ...newPin, imageUrl: '' }); }}
                    style={{ padding: '4px 12px', fontSize: '0.8rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: photoInputType === 'camera' ? '#059669' : '#f8fafc', color: photoInputType === 'camera' ? '#fff' : '#334155', cursor: 'pointer' }}
                  >
                    📷 Camera
                  </button>
                  <button 
                    type="button" 
                    onClick={() => { setPhotoInputType('url'); setNewPin({ ...newPin, imageUrl: '' }); }}
                    style={{ padding: '4px 12px', fontSize: '0.8rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: photoInputType === 'url' ? '#2563eb' : '#f8fafc', color: photoInputType === 'url' ? '#fff' : '#334155', cursor: 'pointer' }}
                  >
                    🔗 Image URL
                  </button>
                </div>

                {photoInputType === 'file' ? (
                  <input type="file" accept="image/*" onChange={handleFileUpload} style={{ fontSize: '0.85rem', width: '100%' }} />
                ) : photoInputType === 'camera' ? (
                  <input 
                    type="file" 
                    accept="image/*" 
                    capture="environment"
                    onChange={handleFileUpload} 
                    style={{ fontSize: '0.85rem', width: '100%' }} 
                  />
                ) : (
                  <input 
                    type="url" 
                    placeholder="https://example.com/photo.jpg" 
                    value={newPin.imageUrl || ''}
                    onChange={(e) => setNewPin({ ...newPin, imageUrl: e.target.value })}
                  />
                )}

                {newPin.imageUrl && (
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ position: 'relative', display: 'inline-block' }}>
                      <img src={newPin.imageUrl} alt="Preview" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                      <button 
                        type="button"
                        onClick={() => setNewPin({ ...newPin, imageUrl: '' })}
                        style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '50%', width: '20px', height: '20px', cursor: 'pointer', fontSize: '11px' }}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ marginTop: '8px' }}>
                      <button type="button" onClick={handleAnalyzeImage} disabled={isAnalyzing} style={{ background: '#10b981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {isAnalyzing ? '⏳ Analyzing...' : '🤖 Auto-Categorize with AI'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <label>Category</label>
              <select value={newPin.category} onChange={(e) => setNewPin({ ...newPin, category: e.target.value })}>
                <option value="Waste">Waste / Dumping</option>
                <option value="Infrastructure">Infrastructure</option>
                <option value="Water">Water Leak / Pollution</option>
                <option value="Public Property">Public Property</option>
              </select>

              <label>Severity</label>
              <select value={newPin.severity} onChange={(e) => setNewPin({ ...newPin, severity: e.target.value })}>
                <option value="Low">🟢 Low</option>
                <option value="Medium">🟡 Medium</option>
                <option value="High">🟠 High</option>
                <option value="Critical">🔴 Critical</option>
              </select>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <label style={{ margin: 0 }}>Incident Coordinates</label>
                <button
                  type="button"
                  onClick={() => handleLocateMe(true)}
                  disabled={isLocating}
                  style={{
                    padding: '3px 8px',
                    fontSize: '0.75rem',
                    borderRadius: '6px',
                    border: '1px solid #38bdf8',
                    background: '#f0f9ff',
                    color: '#0284c7',
                    fontWeight: '600',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {isLocating ? '⌛ Locating...' : '📍 Use Current GPS'}
                </button>
              </div>

              <div style={{ display: 'flex', gap: '10px' }}>
                <div style={{ flex: 1 }}>
                  <label>Latitude</label>
                  <input type="number" step="any" value={newPin.lat} onChange={(e) => setNewPin({ ...newPin, lat: e.target.value })} required />
                </div>
                <div style={{ flex: 1 }}>
                  <label>Longitude</label>
                  <input type="number" step="any" value={newPin.lng} onChange={(e) => setNewPin({ ...newPin, lng: e.target.value })} required />
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving Pin...' : 'Drop Marker Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;
