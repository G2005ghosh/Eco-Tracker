import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { register } = useAuth();

    // Municipal-style backgrounds
    const backgrounds = [
        'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80',
    ];

    const [currentBgIndex, setCurrentBgIndex] = useState(0);

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentBgIndex((prevIndex) => (prevIndex + 1) % backgrounds.length);
        }, 5000);
        return () => clearInterval(interval);
    }, [backgrounds.length]);

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');

        if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}/.test(password)) {
            setError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
            return;
        }

        setLoading(true);

        try {
            await register(name, email, password);
            navigate('/login');
        } catch (err) {
            setError(err.message || 'Registration failed. Please contact support.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-gov-page">
            <div className="auth-gov-card">
                {/* LEFT BRANDING PANEL */}
                <div 
                    className="auth-gov-panel auth-gov-brand"
                    style={{ backgroundImage: `url(${backgrounds[currentBgIndex]})` }}
                >
                    <div className="auth-gov-brand-content">
                        <div style={{ fontSize: '36px', marginBottom: '16px' }}>🏛️</div>
                        <h2>Citizen Registration</h2>
                        <p>Create your official profile to submit real-time geographic hazard reports and maintain community safety.</p>
                        
                        <div className="auth-gov-checklist">
                            <div><span>✔️</span> Obtain secure portal access</div>
                            <div><span>✔️</span> Submit geographic hazard reports</div>
                            <div><span>✔️</span> Track resolution transparency</div>
                        </div>
                    </div>
                </div>

                {/* RIGHT FORM PANEL */}
                <div className="auth-gov-panel auth-gov-form">
                    <h1>Create Account</h1>
                    <p className="auth-gov-form-subtitle">Resident Registration System</p>

                    {error && <div className="auth-gov-error">{error}</div>}

                    <form onSubmit={handleRegister}>
                        <div>
                            <label>Legal Full Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="John Doe"
                                required
                            />
                        </div>

                        <div>
                            <label>Email Address</label>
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
                                    placeholder="Create a strong password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="password-toggle-btn"
                                    onClick={() => setShowPassword(!showPassword)}
                                    title={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="btn-gov-submit" disabled={loading}>
                            {loading ? 'Creating Record...' : 'Register Profile'}
                        </button>
                    </form>

                    <div className="auth-gov-footer">
                        Already have a registered account?{' '}
                        <Link to="/login">Sign In Here</Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;