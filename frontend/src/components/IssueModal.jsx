import React, { useState } from 'react';

const IssueModal = ({ isOpen, onClose, onSubmit, location }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Illegal Dumping');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      title,
      category,
      description,
      latitude: location.lat,
      longitude: location.lng,
    });
    setTitle('');
    setDescription('');
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <h3>📢 Report an Issue</h3>
        <p style={{ fontSize: '0.85rem', color: '#64748b' }}>
          Pin: {location?.lat.toFixed(4)}, {location?.lng.toFixed(4)}
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              required
              placeholder="e.g., Overflowing trash bin"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="form-input">
              <option value="Illegal Dumping">Illegal Dumping</option>
              <option value="Broken Streetlight">Broken Streetlight</option>
              <option value="Overflowing Recycle Bin">Overflowing Recycle Bin</option>
              <option value="Water Leakage">Water Leakage</option>
              <option value="Hazardous Tree Branch">Hazardous Tree Branch</option>
            </select>
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              required
              rows="3"
              placeholder="Provide brief details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn-cancel">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Submit Report
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default IssueModal;