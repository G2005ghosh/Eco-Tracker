import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import '../App.css';

const backgroundImages = [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80'
];

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    
    const navigate = useNavigate();
    const { register } = useAuth();

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentImageIndex((prevIndex) => (prevIndex + 1) % backgroundImages.length);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');

        if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(password)) {
            setError('Security standard not met: Password requires 8+ chars, upper/lowercase, and a number.');
            return;
        }

        setLoading(true);

        try {
            await register(name, email, password);
            navigate('/login');
        } catch (err) {
            setError(err.message || 'Registration failed. Contact municipal IT support.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div 
            className="auth-gov-page"
            style={{ 
                '--bg-image': `url('${backgroundImages[currentImageIndex]}')`,
                transition: 'background-image 1s ease-in-out'
            }}
        >
            <div className="auth-gov-card">
                
                {/* Left Brand Panel for Mobile */}
                <div 
                    className="auth-gov-panel auth-gov-brand" 
                    style={{ 
                        '--bg-image': `url('${backgroundImages[currentImageIndex]}')`,
                        transition: 'background-image 1s ease-in-out'
                    }}
                >
                    <div className="auth-gov-brand-content">
                        <h2>🏛️ CivicEnviro System</h2>
                        <p>Citizen Profile Initialization.</p>
                        <div className="auth-gov-checklist">
                            <div>✓ Official records creation</div>
                            <div>✓ Requires valid identification data</div>
                            <div>✓ Subject to municipal verification</div>
                        </div>
                    </div>
                </div>

                {/* Right Form Panel */}
                <div className="auth-gov-panel auth-gov-form">
                    <h1>Create Profile</h1>
                    <span className="auth-gov-greeting">Initialize your municipal record.</span>

                    {error && <div className="auth-gov-error">{error}</div>}

                    <form onSubmit={handleRegister}>
                        <div>
                            <label>Legal Full Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. John Doe"
                                required
                            />
                        </div>

                        <div>
                            <label>Primary Email Address</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@example.com"
                                required
                            />
                        </div>

                        <div>
                            <label>Secure Password</label>
                            <div className="password-input-wrapper">
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Generate security key"
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-toggle-btn"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="btn-gov-submit" disabled={loading}>
                            {loading ? 'Processing...' : 'Initialize Profile'}
                        </button>
                    </form>

                    <div className="auth-gov-footer">
                        Profile already exists? <Link to="/login">Authorize Access</Link>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default Register;